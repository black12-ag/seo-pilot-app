import { API_ENGINE, ENGINE_IDS, engines } from "./engines/index.mjs";
import { JobError, runJob } from "./job.mjs";
import { createLockdowns } from "./lockdown-records.mjs";
import { log } from "./log.mjs";
import { createProbes } from "./probes.mjs";
import { createQueue } from "./queue.mjs";
import { createStore } from "./store.mjs";

const DAY_MS = 24 * 60 * 60_000;
const SAFE_MODEL = /^[A-Za-z0-9][A-Za-z0-9 ._()-]{0,79}$/;
const engineById = (id) => (Object.hasOwn(engines, id) ? engines[id] : null);

/** CLIs rename their models, so the default is one this CLI really lists. */
function defaultModelFor(engine, probe) {
  const models = probe?.models ?? engine.fallbackModels;
  if (models.includes(engine.defaultModel)) return engine.defaultModel;
  return models.find((model) => /\blow\b/i.test(model)) ?? models[0];
}

export function createEngineService(config) {
  const store = createStore(config.stateFile);
  const queue = createQueue({
    limit: config.queueLimit,
    waitMs: config.queueWaitMs,
  });
  let recentJobs = [];
  const { resolveBinary, getProbe } = createProbes(config);
  const { lockdowns, running, startLockdown, lockdownIsCurrent } =
    createLockdowns({ config, queue, resolveBinary, getProbe });

  async function modelFor(state, engineId) {
    if (state.engine === engineId && state.model) return state.model;
    const engine = engines[engineId];
    return defaultModelFor(engine, await getProbe(engine));
  }

  /** Tests the main model, then the quick one if there is one. */
  async function testModels(state, engineId) {
    const record = await startLockdown(
      engineId,
      await modelFor(state, engineId),
    );
    return record.state === "passed" &&
      state.engine === engineId &&
      state.quickModel
      ? startLockdown(engineId, state.quickModel)
      : record;
  }

  async function describeEngine(engine, state) {
    const probe = await getProbe(engine);
    const record = lockdowns.get(engine.id);
    const current = await lockdownIsCurrent(
      engine,
      await modelFor(state, engine.id),
    );
    const knownGood = probe?.version
      ? engine.knownGoodVersions.includes(probe.version)
      : false;
    return {
      label: engine.label,
      installed: probe?.installed ?? false,
      version: probe?.version ?? null,
      knownGood,
      versionWarning:
        probe?.version && !knownGood
          ? `Version ${probe.version} hasn't been checked. Known good: ${engine.knownGoodVersions.join(", ")}. The lockdown test still decides whether it runs.`
          : null,
      verified: engine.verified,
      signedIn: probe?.signedIn ?? false,
      defaultModel: defaultModelFor(engine, probe),
      models: probe?.models ?? engine.fallbackModels,
      lockdown: {
        state: running.has(engine.id)
          ? "running"
          : record
            ? record.state === "passed" && !current
              ? "stale"
              : record.state
            : "not_run",
        checkedAt: record?.checkedAt ?? null,
        checks: record?.checks ?? null,
        message: running.has(engine.id)
          ? "The lockdown test is running."
          : record?.state === "passed" && !current
            ? "The CLI or its model changed since the last test, so it must pass again."
            : (record?.message ?? "No lockdown test has run yet."),
      },
    };
  }

  async function status() {
    const state = await store.read();
    const entries = await Promise.all(
      Object.values(engines).map(async (engine) => [
        engine.id,
        await describeEngine(engine, state),
      ]),
    );
    const details = Object.fromEntries(entries);
    if (state.engine === API_ENGINE)
      return {
        engine: API_ENGINE,
        model: null,
        usable: true,
        message: null,
        queue: queue.stats(),
        engines: details,
      };
    const engine = engineById(state.engine);
    if (!engine)
      return {
        engine: state.engine,
        model: state.model,
        usable: false,
        message: "The saved engine couldn't be read. Choose one again.",
        queue: queue.stats(),
        engines: details,
      };
    const usable = await lockdownIsCurrent(
      engine,
      await modelFor(state, state.engine),
    );
    const lockdown = details[state.engine].lockdown;
    if (!usable && ["stale", "not_run"].includes(lockdown.state))
      void startLockdown(state.engine, await modelFor(state, state.engine));
    return {
      engine: state.engine,
      model: await modelFor(state, state.engine),
      quickModel: state.quickModel ?? null,
      usable,
      message: usable ? null : lockdown.message,
      queue: queue.stats(),
      engines: details,
    };
  }

  async function listModels(engineId) {
    const engine = engineById(engineId);
    if (!engine) return null;
    const probe = await getProbe(engine);
    return {
      engine: engineId,
      defaultModel: defaultModelFor(engine, probe),
      models: probe?.models ?? engine.fallbackModels,
    };
  }

  async function setEngine(engineId, requestedModel, quickModel) {
    if (!ENGINE_IDS.includes(engineId)) throw new JobError("bad_engine");
    if (engineId === API_ENGINE) {
      if (requestedModel || quickModel) throw new JobError("bad_model");
      await store.write({ engine: API_ENGINE, model: null });
      return status();
    }
    const engine = engines[engineId];
    const probe = await getProbe(engine);
    const model = requestedModel || defaultModelFor(engine, probe);
    const allowed = new Set([
      ...engine.fallbackModels,
      ...(probe?.models ?? []),
    ]);
    for (const name of quickModel ? [model, quickModel] : [model])
      if (!SAFE_MODEL.test(name) || !allowed.has(name))
        throw new JobError("bad_model");
    await store.write({
      engine: engineId,
      model,
      ...(quickModel ? { quickModel } : {}),
    });
    return status();
  }

  /** Runs the lockdown test now, even if an earlier one passed. */
  async function test(requestedEngine) {
    const state = await store.read();
    const engineId = requestedEngine || state.engine;
    if (!ENGINE_IDS.includes(engineId)) throw new JobError("bad_engine");
    if (engineId === API_ENGINE)
      return {
        engine: API_ENGINE,
        passed: true,
        message: "API key mode doesn't use a CLI, so there is nothing to test.",
        checks: null,
      };
    const started = Date.now();
    lockdowns.delete(engineId);
    const record = await testModels(state, engineId);
    return {
      engine: engineId,
      model: await modelFor(state, engineId),
      passed: record.state === "passed",
      message: record.message,
      checks: record.checks,
      durationMs: Date.now() - started,
    };
  }

  const jobModel = async (state, quick) =>
    (quick && state.quickModel) || (await modelFor(state, state.engine));

  /** Keeps one busy day from using up the plan. A restart starts over. */
  function countJob() {
    const now = Date.now();
    recentJobs = recentJobs.filter((at) => now - at < DAY_MS);
    if (config.dailyJobs && recentJobs.length >= config.dailyJobs)
      throw new JobError("daily_limit");
    recentJobs.push(now);
  }

  /** Runs a test first if one is due. Throws if the engine has to stay off. */
  async function passGate(state, quick) {
    if (state.engine === API_ENGINE) throw new JobError("engine_is_api");
    const engine = engineById(state.engine);
    if (!engine) throw new JobError("engine_blocked");
    const model = await jobModel(state, quick);
    const binary = await resolveBinary(engine);
    if (!binary) throw new JobError("not_installed");
    if (await lockdownIsCurrent(engine, model)) return;
    // A failed test holds until someone presses Test or the binary changes,
    // so a blocked engine doesn't spend quota on every request.
    const earlier = lockdowns.get(engine.id);
    if (
      earlier?.state === "failed" &&
      [null, binary.signature].includes(earlier.signature)
    )
      throw new JobError("engine_blocked");
    const record = await startLockdown(state.engine, model);
    if (record.state !== "passed") throw new JobError("engine_blocked");
  }

  async function generate({ prompt, schema, timeoutMs, quick }, signal) {
    await passGate(await store.read(), quick);
    const started = Date.now();
    const run = await queue.run(async () => {
      // The choice, the binary and the verdict can all change during the wait,
      // so what runs is decided here, right before the CLI starts.
      const state = await store.read();
      if (state.engine === API_ENGINE) throw new JobError("engine_is_api");
      const engine = engineById(state.engine);
      if (!engine) throw new JobError("engine_blocked");
      const model = await jobModel(state, quick);
      const binary = await resolveBinary(engine);
      if (!binary) throw new JobError("not_installed");
      if (!(await lockdownIsCurrent(engine, model)))
        throw new JobError("engine_blocked");
      countJob();
      const job = await runJob(
        {
          engine,
          binary: binary.path,
          model,
          quick,
          prompt,
          schema,
          timeoutMs: Math.min(
            timeoutMs ?? config.jobTimeoutMs,
            config.jobTimeoutMs,
          ),
          signal,
        },
        config,
      );
      log("job.finished", {
        engine: engine.id,
        model,
        ms: Date.now() - started,
        failure: job.failure,
        tools: job.tools,
        lockProblems: job.lockProblems,
      });
      // A locked engine never reports a tool. If one does, nothing it wrote can
      // be trusted and the engine stays off until a test passes. This is set
      // before the queue moves on, so the next job sees it.
      if (job.tools.length || job.lockProblems.length)
        lockdowns.set(engine.id, {
          state: "failed",
          message:
            "Blocked: this CLI used a tool during real work. It stays off until a test passes.",
          checkedAt: Date.now(),
          signature: binary.signature,
          models: [],
          version: null,
          checks: {
            read: "blocked",
            command: "blocked",
            web: "blocked",
            tools: "escaped",
          },
        });
      return { engine, model, job };
    }, signal);
    const { engine, model, job } = run;
    if (job.tools.length || job.lockProblems.length)
      throw new JobError("lockdown_violation");
    if (job.failure) throw new JobError(job.failure);
    if (schema && (typeof job.structured !== "object" || !job.structured))
      throw new JobError("malformed_output");
    if (!schema && !job.text) throw new JobError("malformed_output");
    return {
      engine: engine.id,
      model,
      text: schema ? JSON.stringify(job.structured) : job.text,
      structured: schema ? job.structured : null,
      usage: job.usage,
      durationMs: Date.now() - started,
      billing: "included_in_subscription",
    };
  }

  /** At start, only the chosen engine is tested. A test can use real quota. */
  async function startUp() {
    const state = await store.read();
    if (engineById(state.engine)) void testModels(state, state.engine);
  }

  return { status, listModels, setEngine, test, generate, startUp };
}
