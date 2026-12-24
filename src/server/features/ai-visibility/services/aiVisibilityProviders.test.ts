import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  defaultAiEngine,
  offeredAiEngines,
  requireReadyAiEngines,
  splitReadyAiEngines,
} from "./aiVisibilityProviders";

const mocks = vi.hoisted(() => ({
  dataforseo: vi.fn(),
  ownEngine: vi.fn(),
}));
vi.mock("@/server/lib/provider-access", () => ({
  hasDataforseoAccess: mocks.dataforseo,
}));
vi.mock("../providers/aiEngineEvidence", () => ({
  ownAiEngineView: mocks.ownEngine,
}));

const ready = {
  connected: true,
  available: true,
  label: "agy · m",
  reason: null,
};
const off = {
  connected: false,
  available: false,
  label: null,
  reason: "It isn't reachable.",
};
const offline = { ...off, connected: true };

const workspace = { organizationId: "org" };

beforeEach(() => {
  mocks.dataforseo.mockReset().mockResolvedValue(false);
  mocks.ownEngine.mockReset().mockResolvedValue(off);
});

describe("AI visibility providers", () => {
  it("offers the own engine first when there is no DataForSEO key", () => {
    expect(offeredAiEngines({ dataforseo: false, ownEngine: ready })).toEqual([
      "own_ai",
    ]);
    expect(
      offeredAiEngines({ dataforseo: true, ownEngine: ready }).at(-1),
    ).toBe("own_ai");
    expect(
      offeredAiEngines({ dataforseo: true, ownEngine: off }),
    ).not.toContain("own_ai");
    // With neither, setup still lists DataForSEO's engines.
    expect(offeredAiEngines({ dataforseo: false, ownEngine: off })).toContain(
      "chatgpt",
    );
  });

  it("keeps the own engine while its computer is off", async () => {
    expect(offeredAiEngines({ dataforseo: false, ownEngine: offline })).toEqual(
      ["own_ai"],
    );
    mocks.ownEngine.mockResolvedValue(offline);
    expect(await defaultAiEngine(workspace)).toBe("own_ai");
    expect(await splitReadyAiEngines(["own_ai"], workspace)).toMatchObject({
      ready: [],
      skipped: ["own_ai"],
    });
  });

  it("collects each engine only through its own provider", async () => {
    mocks.ownEngine.mockResolvedValue(ready);
    expect(
      await splitReadyAiEngines(["chatgpt", "own_ai"], workspace),
    ).toMatchObject({
      ready: ["own_ai"],
      skipped: ["chatgpt"],
    });
    mocks.dataforseo.mockResolvedValue(true);
    mocks.ownEngine.mockResolvedValue(off);
    expect(
      await splitReadyAiEngines(["chatgpt", "own_ai"], workspace),
    ).toMatchObject({
      ready: ["chatgpt"],
      skipped: ["own_ai"],
    });
  });

  it("asks a provider only when one of its engines is chosen", async () => {
    await splitReadyAiEngines(["chatgpt"], workspace);
    expect(mocks.ownEngine).not.toHaveBeenCalled();
    await splitReadyAiEngines(["own_ai"], workspace);
    expect(mocks.dataforseo).toHaveBeenCalledTimes(1);
  });

  it("says why nothing can be collected", async () => {
    await expect(
      requireReadyAiEngines(["own_ai"], workspace),
    ).rejects.toMatchObject({
      reason: "PROVIDER_NOT_CONFIGURED",
    });
    await expect(requireReadyAiEngines(["own_ai"], workspace)).rejects.toThrow(
      "It isn't reachable.",
    );
    await expect(requireReadyAiEngines(["chatgpt"], workspace)).rejects.toThrow(
      "DATAFORSEO_API_KEY",
    );
  });
});
