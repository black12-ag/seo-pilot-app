import { describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({
  env: { AUTH_MODE: "password", BETTER_AUTH_URL: "https://seo.example.com" },
}));
import { Route as PrivacyRoute } from "./privacy";
import { Route as TermsRoute } from "./terms";

type Handlers = {
  server: {
    handlers: { GET: (input: { request: Request }) => Promise<Response> };
  };
};

async function read(route: unknown) {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the static handler is read
  const { handlers } = (route as { options: Handlers }).options.server;
  const request = new Request("https://seo.example.com/privacy");
  return (await handlers.GET({ request })).text();
}

describe("legal pages", () => {
  it("names what the policy must disclose", async () => {
    const privacy = await read(PrivacyRoute);
    for (const text of ["DataForSEO", "OpenRouter", "PostHog", "13 months"]) {
      expect(privacy).toContain(text);
    }
    expect(privacy).toContain("support@viral4all.com");
  });

  it("describes the page to search engines and link previews", async () => {
    const privacy = await read(PrivacyRoute);
    expect(privacy).toMatch(/<meta name="description" content="[^"]{70,160}"/);
    expect(privacy).toContain(
      '<link rel="canonical" href="https://seo.example.com/privacy" />',
    );
  });

  it("states the age limit and links the policy", async () => {
    const terms = await read(TermsRoute);
    expect(terms).toContain("at least 18");
    expect(terms).toContain('href="/privacy"');
  });
});
