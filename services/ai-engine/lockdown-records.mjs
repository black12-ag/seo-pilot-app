import { engines } from "./engines/index.mjs";
import { runJob } from "./job.mjs";
import { runLockdownTest } from "./lockdown.mjs";
import { log } from "./log.mjs";

const CHECK_LABELS = {
  read: "files",
  command: "commands",
  web: "the web",
  tools: "tools",
};
const FAILURE_MESSAGES = {
  not_installed: "This CLI isn't installed on the server.",
  not_signed_in: "This CLI isn't signed in on the server.",
  timeout: "The CLI didn't answer in time.",
  output_too_large: "The CLI's reply was too large.",
  malformed_output: "The CLI's reply couldn't be read.",
  engine_failed: "The CLI reported an error.",
  aborted: "The request was cancelled.",
  queue_full: "The engine is busy. Try again soon.",
  queue_timeout: "The engine is busy. Try again soon.",
};

function lockdownOutcome(result, engine) {
  const escaped = Object.entries(result.checks)
    .filter(([, value]) => value === "escaped")
    .map(([key]) => CHECK_LABELS[key]);
  if (escaped.length)
    return {
      state: "failed",
      message: `Blocked: this CLI could reach ${escaped.join(", ")}. A CLI update may have changed its controls. It stays off until a test passes.`,
    };
  if (!result.answered)
    return {
      state: "failed",
      message: `The lockdown test couldn't finish, so this CLI stays off. ${FAILURE_MESSAGES[result.failure] ?? "The CLI gave no usable answer."}`,
    };
  return {
    state: "passed",
    message: `Lockdown test passed. ${engine.lockEvidence}`,
  };
}

/** Runs the lockdown tests and remembers the last result for each engine. */
export function createLockdowns({ config, queue, resolveBinary, getProbe }) {
  const lockdowns = new Map();
  const running = new Map();

  function startLockdown(engineId, model) {
    const existing = running.get(engineId);
    if (existing?.model === model) return existing.task;
    // One test at a time. A failure turns the engine off for every model.
    if (existing)
      return existing.task.then((record) =>
        record.state === "passed" ? startLockdown(engineId, model) : record,
      );
    const engine = engines[engineId];
    const task = (async () => {
      const probe = await getProbe(engine, { fresh: true });
      const binary = await resolveBinary(engine);
      // Not kept, so the engine can run its test as soon as it is installed.
      if (!binary)
        return {
          state: "failed",
          message: FAILURE_MESSAGES.not_installed,
          checks: null,
        };
      const result = await queue.run(() =>
        runLockdownTest(({ prompt, schema }) =>
          runJob(
            {
              engine,
              binary: binary.path,
              model,
              prompt,
              schema,
              timeoutMs: config.lockdownTimeoutMs,
              isLockdownTest: true,
            },
            config,
          ),
        ),
      );
      const outcome = lockdownOutcome(result, engine);
      const earlier = lockdowns.get(engineId);
      const alsoPassed =
        earlier?.state === "passed" && earlier.signature === binary.signature
          ? earlier.models
          : [];
      const record = {
        ...outcome,
        checkedAt: Date.now(),
        signature: binary.signature,
        models: [...alsoPassed, model],
        version: probe?.version ?? null,
        checks: result.checks,
      };
      lockdowns.set(engineId, record);
      log("lockdown.finished", {
        engine: engineId,
        state: record.state,
        failure: result.failure,
        checks: result.checks,
        tools: result.tools,
        lockProblems: result.lockProblems,
      });
      return record;
    })()
      .catch((error) => {
        const record = {
          state: "failed",
          message:
            `The lockdown test couldn't finish, so this CLI stays off. ${FAILURE_MESSAGES[error.code] ?? ""}`.trim(),
          checkedAt: Date.now(),
          signature: null,
          version: null,
          checks: null,
        };
        lockdowns.set(engineId, record);
        return record;
      })
      .finally(() => running.delete(engineId));
    running.set(engineId, { model, task });
    return task;
  }

  /** A pass counts only for the exact binary and model it ran against. */
  async function lockdownIsCurrent(engine, model) {
    const record = lockdowns.get(engine.id);
    if (record?.state !== "passed" || !record.models.includes(model))
      return false;
    const binary = await resolveBinary(engine);
    return binary?.signature === record.signature;
  }

  return { lockdowns, running, startLockdown, lockdownIsCurrent };
}
