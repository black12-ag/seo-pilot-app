import { QueryClient } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { signUpStatusQueryOptions } from "./signUpStatus";
afterEach(() => vi.unstubAllGlobals());
const status = {
  firstAccount: false,
  googleSignIn: true,
  signUpOpen: false,
  accountEmail: false,
};
it("takes Google visibility from server booleans and rejects guessed values", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(status)));
  expect(
    await new QueryClient().fetchQuery(signUpStatusQueryOptions()),
  ).toEqual(status);
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ ...status, googleSignIn: "configured" }),
      ),
  );
  await expect(
    new QueryClient().fetchQuery({
      ...signUpStatusQueryOptions(),
      retry: false,
    }),
  ).rejects.toThrow();
});
