import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readPages, readSite } from "@/server/lib/scrape";
import { AppError } from "@/server/lib/errors";

vi.mock("@/server/lib/runtime-env", () => ({
  getWorkersEnv: async () => ({}),
  getEnvValueSync: () => undefined,
  getOptionalEnvValue: async (name: string) =>
    name === "CONTEXT_API_KEY" ? "context-test-key" : undefined,
}));

const workspace = { organizationId: "org" };

describe("readSite SSRF guard", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(["169.254.169.254", "localhost:3000"])(
    "blocks %s without fetching it",
    async (host) => {
      const result = await readSite(host);

      expect(result.blocked).toBe(true);
      expect(result.pages).toEqual([]);
      // The blocked host must be rejected before any outbound page fetch.
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});

describe("readPages SSRF guard", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("skips private/metadata URLs without fetching them", async () => {
    const result = await readPages([
      "http://169.254.169.254/latest/meta-data/",
      "http://localhost:3000/admin",
    ]);

    expect(result.blocked).toBe(true);
    expect(result.pages).toEqual([]);
    // Every URL is validated before any outbound fetch.
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("readSite", () => {
  // Unlisted URLs (sitemaps, DoH lookups) 404; a missing route value throws
  // like a failed TLS handshake.
  function stubSite(routes: Record<string, string | null>) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (!(url in routes)) return new Response(null, { status: 404 });
        const target = routes[url];
        if (target === null) throw new TypeError("fetch failed");
        return target.startsWith("http")
          ? new Response(null, { status: 302, headers: { location: target } })
          : new Response(target);
      }),
    );
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows a multi-hop redirect chain to the homepage", async () => {
    stubSite({
      "https://example.com/": "http://www.example.com/",
      "http://www.example.com/": "https://www.example.com/",
      "https://www.example.com/": "Example homepage",
    });

    const result = await readSite("example.com");

    expect(result.pages.map((page) => page.text)).toEqual(["Example homepage"]);
  });

  it("falls back to www when the bare domain can't be read", async () => {
    stubSite({
      "https://example.com/": null,
      "https://www.example.com/": "Example homepage",
    });

    const result = await readSite("example.com");

    expect(result.pages.map((page) => page.url)).toEqual([
      "https://www.example.com/",
    ]);
  });

  it("does not retry an unreadable IP address on www", async () => {
    stubSite({ "https://93.184.216.34/": null });

    const result = await readSite("93.184.216.34");

    expect(result.blocked).toBe(true);
  });

  it("propagates lost authority before a redirect hop", async () => {
    const requests: string[] = [];
    let revoked = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("dns-query"))
          return Response.json({
            Status: 0,
            Answer: [{ type: 1, data: "93.184.216.34" }],
          });
        requests.push(url);
        if (url.endsWith("/sitemap.xml"))
          return new Response(null, { status: 404 });
        if (url === "https://example.com/") {
          revoked = true;
          return new Response(null, {
            status: 302,
            headers: { location: "https://www.example.com/" },
          });
        }
        return new Response("<p>Unexpected page</p>");
      }),
    );
    await expect(
      readSite("example.com", 2, undefined, async () => {
        if (revoked) throw new AppError("FORBIDDEN");
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(requests).not.toContain("https://www.example.com/");
  });

  it("checks authority again before the www retry", async () => {
    const requests: string[] = [];
    let revoked = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("dns-query"))
          return Response.json({
            Status: 0,
            Answer: [{ type: 1, data: "93.184.216.34" }],
          });
        requests.push(url);
        if (url.endsWith("/sitemap.xml"))
          return new Response(null, { status: 404 });
        revoked = true;
        throw new TypeError("fetch failed");
      }),
    );
    await expect(
      readSite("example.com", 2, undefined, async () => {
        if (revoked) throw new AppError("FORBIDDEN");
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(requests.some((url) => url.startsWith("https://www."))).toBe(false);
  });
});

describe("readSite with Context usage", () => {
  // The homepage is blocked, /internal redirects to a private host, and other
  // URLs are missing; Context renders pages.
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("dns-query"))
          return Response.json({
            Status: 0,
            Answer: [{ type: 1, data: "93.184.216.34" }],
          });
        if (url.startsWith("https://api.context.dev/"))
          return Response.json({
            success: true,
            type: "html",
            html: "<title>Store</title><p>Linen sheets</p>",
            metadata: { finalUrl: "https://store.example.com/" },
            finalDOMState: "loaded",
            key_metadata: { credits_consumed: 1 },
          });
        if (url === "https://store.example.com/")
          return new Response(null, { status: 403 });
        if (url === "https://store.example.com/internal")
          return new Response(null, {
            status: 302,
            headers: { location: "http://169.254.169.254/" },
          });
        return new Response(null, { status: 404 });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads a blocked page through Context and counts its credit", async () => {
    const usage = { cloudflareAttempts: 0, contextCredits: 0 };

    const result = await readSite("store.example.com", 3, { usage, workspace });

    expect(result.pages).toEqual([
      {
        url: "https://store.example.com/",
        title: "Store",
        text: "Store Linen sheets",
      },
    ]);
    expect(usage.contextCredits).toBe(1);
  });

  it("does not spend Context credits on a missing page", async () => {
    const usage = { cloudflareAttempts: 0, contextCredits: 0 };

    await readPages(["https://store.example.com/missing"], 1, {
      usage,
      workspace,
    });

    expect(usage.contextCredits).toBe(0);
  });

  it("does not send a redirect to a blocked host to Context", async () => {
    const usage = { cloudflareAttempts: 0, contextCredits: 0 };

    await readPages(["https://store.example.com/internal"], 1, {
      usage,
      workspace,
    });

    expect(usage.contextCredits).toBe(0);
  });

  it("does not issue Context fallback after authority is revoked", async () => {
    const usage = { cloudflareAttempts: 0, contextCredits: 0 };
    let revoked = false;
    const requests: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("dns-query"))
          return Response.json({
            Status: 0,
            Answer: [{ type: 1, data: "93.184.216.34" }],
          });
        requests.push(url);
        if (url.endsWith("/sitemap.xml"))
          return new Response(null, { status: 404 });
        revoked = true;
        return new Response(null, { status: 403 });
      }),
    );
    await expect(
      readSite("store.example.com", 2, { usage, workspace }, async () => {
        if (revoked) throw new AppError("FORBIDDEN");
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(
      requests.some((url) => url.startsWith("https://api.context.dev/")),
    ).toBe(false);
    expect(usage.contextCredits).toBe(0);
  });
});
