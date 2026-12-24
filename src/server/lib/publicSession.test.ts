import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    AUTH_MODE: "password",
    BETTER_AUTH_URL: "https://seo.example.com",
  },
  getSession: vi.fn(),
}));
vi.mock("cloudflare:workers", () => ({ env: mocks.env }));
vi.mock("@/lib/auth", () => ({
  hasBetterAuthConfig: () => true,
  getAuth: () => ({ api: { getSession: mocks.getSession } }),
}));

import { load } from "cheerio";
import { Route as WelcomeRoute } from "@/routes/welcome";
import { Route as SkillsRoute } from "@/routes/docs/skills/index";
import { Route as PricingRoute } from "@/routes/pricing";
import { Route as PrivacyRoute } from "@/routes/privacy";

const pages = [
  ["/welcome", WelcomeRoute],
  ["/docs/skills", SkillsRoute],
  ["/privacy", PrivacyRoute],
  ["/pricing", PricingRoute],
] as const;

type Page = {
  options: {
    server: {
      handlers: { GET: (input: { request: Request }) => Promise<Response> };
    };
  };
};

async function open(path: string, route: unknown, cookie?: string) {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the page's GET handler is read
  const { handlers } = (route as Page).options.server;
  const response = await handlers.GET({
    request: new Request(`https://seo.example.com${path}`, {
      headers: cookie ? { cookie } : {},
    }),
  });
  const $ = load(await response.text());
  const menu = $("nav[aria-label='Main navigation'], .mobile-menu");
  return {
    openApp: menu.find("a[href='/']").text(),
    signIn: menu.find("a[href='/sign-in']").text(),
    cache: response.headers.get("cache-control"),
    vary: response.headers.get("vary"),
  };
}

const COOKIE = "__Secure-better-auth.session_token=abc";

beforeEach(() => {
  mocks.env.AUTH_MODE = "password";
  mocks.getSession.mockReset().mockResolvedValue({ user: { id: "user" } });
});

describe.each(pages)("the menu on %s", (path, route) => {
  it("offers the app to a signed-in person and sign-in to everyone else", async () => {
    const visitor = await open(path, route);
    expect(visitor.signIn).toContain("Sign in");
    expect(visitor.openApp).toBe("");
    expect(mocks.getSession).not.toHaveBeenCalled();

    const member = await open(path, route, COOKIE);
    expect(member.openApp).toContain("Open app");
    expect(member.signIn).toBe("");
    // One visitor's menu must never be served to another from a cache.
    expect(member.cache).toContain("private");
    expect(member.vary).toBe("Cookie");
  });

  it("offers sign-in when the session has ended or can't be read", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    expect((await open(path, route, COOKIE)).signIn).toContain("Sign in");

    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    mocks.getSession.mockRejectedValueOnce(new Error("database is down"));
    expect((await open(path, route, COOKIE)).signIn).toContain("Sign in");
  });

  it("offers the app where there are no accounts to sign in to", async () => {
    mocks.env.AUTH_MODE = "local_noauth";
    expect((await open(path, route)).openApp).toContain("Open app");
  });
});
