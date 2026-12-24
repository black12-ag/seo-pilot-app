import { generateText } from "ai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  buildChatAgentModel,
  buildSamChatModel,
  resolveAiRoute,
} from "@/server/lib/openrouter";
import { requireOpenRouterCostUsd } from "@/server/lib/chatAgent";
import { getAiEngineConnection } from "./client";
import { aiAccessKind, aiBackendId } from "./billing";

const engineEnv = {
  AI_ENGINE_URL: "http://engine.test",
  AI_ENGINE_TOKEN: "t".repeat(40),
};
const fetchMock = vi.fn<typeof fetch>();

function statusReply(engine: string, usable = true) {
  return Response.json({
    engine,
    model: engine === "api" ? null : "Gemini 3.8 Flash (Low)",
    usable,
    message: usable ? null : "Blocked: this CLI could reach files.",
    queue: { running: 0, waiting: 0 },
    engines: {},
  });
}

const workspace = { organizationId: "org" };

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllEnvs());

it("uses the API key, with no service call, when the service isn't set up", async () => {
  const route = await resolveAiRoute({ OPENROUTER_API_KEY: "key" }, workspace);
  expect(route).toEqual({ access: { apiKey: "key" }, message: null });
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  ["a URL with no token", { AI_ENGINE_URL: "http://engine.test" }],
  ["a token with no URL", { AI_ENGINE_TOKEN: "t".repeat(40) }],
  [
    "a URL with no scheme",
    { AI_ENGINE_URL: "127.0.0.1:8719", AI_ENGINE_TOKEN: "t".repeat(40) },
  ],
  [
    "a URL with a login in it",
    {
      AI_ENGINE_URL: "http://a:b@engine.test",
      AI_ENGINE_TOKEN: "t".repeat(40),
    },
  ],
])("stops rather than spending the API key with %s", async (_name, env) => {
  const route = await resolveAiRoute(
    { ...env, OPENROUTER_API_KEY: "key" },
    workspace,
  );
  expect(route.access).toBeNull();
  expect(route.message).toContain("AI_ENGINE_URL");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("names both routes when nothing is set up", async () => {
  const route = await resolveAiRoute({}, workspace);
  expect(route.access).toBeNull();
  expect(route.message).toContain("API key");
  expect(route.message).toContain("subscription");
});

it("follows the service when it says API key", async () => {
  fetchMock.mockResolvedValueOnce(statusReply("api"));
  const route = await resolveAiRoute(
    {
      ...engineEnv,
      OPENROUTER_API_KEY: "key",
    },
    workspace,
  );
  expect(route.access).toEqual({ apiKey: "key" });
});

it("explains API key mode with no key", async () => {
  fetchMock.mockResolvedValueOnce(statusReply("api"));
  const route = await resolveAiRoute(engineEnv, workspace);
  expect(route.access).toBeNull();
  expect(route.message).toContain("OPENROUTER_API_KEY");
});

it("uses a subscription engine that passed its test, with no key at all", async () => {
  fetchMock.mockResolvedValueOnce(statusReply("agy"));
  const route = await resolveAiRoute(engineEnv, workspace);
  expect(route.access && "subscription" in route.access).toBe(true);
  expect(aiBackendId(route.access)).toBe("subscription-agy");
  expect(aiAccessKind(route.access)).toBe("subscription");
});

it("doesn't fall back to the key when the engine is blocked", async () => {
  fetchMock.mockResolvedValueOnce(statusReply("agy", false));
  const route = await resolveAiRoute(
    {
      ...engineEnv,
      OPENROUTER_API_KEY: "key",
    },
    workspace,
  );
  expect(route.access).toBeNull();
  expect(route.message).toContain("Blocked");
});

it("doesn't fall back to the key when the service is down", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("connection refused"));
  const route = await resolveAiRoute(
    {
      ...engineEnv,
      OPENROUTER_API_KEY: "key",
    },
    workspace,
  );
  expect(route.access).toBeNull();
  expect(route.message).toContain("isn't reachable");
});

it("refuses subscription mode on the hosted service", async () => {
  const hosted = {
    ...engineEnv,
    AUTH_MODE: "hosted",
    OPENROUTER_API_KEY: "key",
  };
  expect(getAiEngineConnection(hosted)).toBeNull();
  expect((await resolveAiRoute(hosted, workspace)).access).toEqual({
    apiKey: "key",
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each(["ftp://engine.test", "http://user:pass@engine.test", "not a url"])(
  "ignores the bad service address %s",
  (url) => {
    expect(
      getAiEngineConnection({ ...engineEnv, AI_ENGINE_URL: url }),
    ).toBeNull();
  },
);

it("switches SAM's engine between calls, with no restart", async () => {
  const env = { ...engineEnv, OPENROUTER_API_KEY: "key" };
  const model = buildSamChatModel(env, "low", () =>
    resolveAiRoute(env, workspace),
  );
  fetchMock.mockImplementation(async (input) => {
    const url = z.string().parse(input);
    if (url.endsWith("/v1/status")) return statusReply("agy");
    if (url.endsWith("/v1/generate"))
      return Response.json({
        engine: "agy",
        model: "Gemini 3.8 Flash (Low)",
        text: "from the subscription",
        structured: null,
        usage: null,
        billing: "included_in_subscription",
      });
    throw new Error(`Unexpected call to ${url}`);
  });
  const result = await generateText({ model, prompt: "hi" });
  expect(result.text).toBe("from the subscription");

  fetchMock.mockImplementation(async (input) => {
    const url = z.string().parse(input);
    if (url.endsWith("/v1/status")) return statusReply("agy", false);
    throw new Error(`Unexpected call to ${url}`);
  });
  await expect(
    generateText({ model, prompt: "hi", maxRetries: 0 }),
  ).rejects.toThrow("Blocked");
});

it("doesn't trip the cost check on a subscription run, and still does otherwise", () => {
  expect(
    requireOpenRouterCostUsd({
      aiEngine: {
        billing: "included_in_subscription",
        engine: "agy",
        model: "m",
      },
    }),
  ).toBe(0);
  expect(() => requireOpenRouterCostUsd({})).toThrow();
});

it("sends checks to the quick model and everything else to the main one", async () => {
  const jobs: unknown[] = [];
  fetchMock.mockImplementation(async (input, init) => {
    if (z.string().parse(input).endsWith("/v1/status"))
      return Response.json({
        engine: "codex",
        model: "gpt-6.1-sol",
        quickModel: "gpt-6-luna",
        usable: true,
        message: null,
        queue: { running: 0, waiting: 0 },
        engines: {},
      });
    jobs.push(
      z
        .object({ quick: z.boolean().optional() })
        .parse(JSON.parse(z.string().parse(init?.body))).quick,
    );
    return Response.json({
      engine: "codex",
      model: "m",
      text: "ok",
      structured: null,
      usage: null,
      billing: "included_in_subscription",
    });
  });
  const { access } = await resolveAiRoute(engineEnv, workspace);
  if (!access) throw new Error("no access");
  const check = buildChatAgentModel(access, undefined, "low");
  const draft = buildChatAgentModel(access, undefined, "low", "careful");
  const chat = buildChatAgentModel(access);
  expect([check.modelId, draft.modelId, chat.modelId]).toEqual([
    "codex/gpt-6-luna",
    "codex/gpt-6.1-sol",
    "codex/gpt-6.1-sol",
  ]);
  for (const model of [check, draft])
    await generateText({ model, prompt: "x" });
  expect(jobs).toEqual([true, undefined]);
});
