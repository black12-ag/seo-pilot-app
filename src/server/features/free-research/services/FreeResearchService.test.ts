import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cache: new Map<string, unknown>(),
  ideas: vi.fn(),
  backlinks: vi.fn(),
}));

vi.mock("cloudflare:workers", () => ({
  env: {},
  waitUntil: (promise: Promise<unknown>) => void promise,
}));
vi.mock("@/server/lib/public-dns", () => ({
  resolvePublicDnsRecords: async () => ({ status: 0, answers: [] }),
}));
vi.mock("@/server/lib/r2-cache", () => ({
  buildCacheKey: async (prefix: string, params: Record<string, unknown>) =>
    `${prefix}:${JSON.stringify(params)}`,
  getCached: async (key: string) => mocks.cache.get(key) ?? null,
  setCached: async (key: string, value: unknown) =>
    void mocks.cache.set(key, value),
}));
vi.mock("@/server/features/gsc/keywordIdeas", () => ({
  getGscKeywordIdeas: mocks.ideas,
}));
vi.mock("@/server/features/gsc/services/GscService", () => ({
  GscNotConnectedError: class GscNotConnectedError extends Error {},
  isExpectedGrantFailure: () => false,
}));
vi.mock("@/server/features/backlinks/services/FreeBacklinksService", () => ({
  FreeBacklinksService: { forProject: mocks.backlinks },
}));

import { GscNotConnectedError } from "@/server/features/gsc/services/GscService";
import { FreeResearchService } from "./FreeResearchService";

const project = { id: "project", domain: "mine.com", languageCode: "en" };
const page = (title: string, ...h2: string[]) =>
  `<html><head><title>${title}</title></head><body>${h2
    .map((text) => `<h2>${text}</h2>`)
    .join("")}</body></html>`;
const sitemap = (...urls: string[]) =>
  `<?xml version="1.0"?><urlset>${urls
    .map((url) => `<url><loc>${url}</loc></url>`)
    .join("")}</urlset>`;

const fetchMock = vi.fn<typeof fetch>();
const addressOf = (input: Parameters<typeof fetch>[0]) =>
  new Request(input).url;
const requested = () =>
  fetchMock.mock.calls
    .filter(([, init]) => init?.method !== "HEAD")
    .map(([input]) => addressOf(input));

/** Serves these addresses; every other one is a 404. */
function serve(files: Record<string, string>) {
  fetchMock.mockImplementation(async (input) => {
    const url = addressOf(input);
    const body = files[url];
    if (body === undefined) return new Response("", { status: 404 });
    const type = url.endsWith(".xml")
      ? "application/xml"
      : url.endsWith(".txt")
        ? "text/plain"
        : "text/html";
    return new Response(body, { headers: { "content-type": type } });
  });
}

beforeEach(() => {
  mocks.cache.clear();
  mocks.ideas.mockResolvedValue({ ideas: [] });
  mocks.backlinks.mockResolvedValue({ tracked: [], selected: null });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("FreeResearchService.keywordGap", () => {
  it("splits competitor topics by what your pages and queries cover", async () => {
    mocks.ideas.mockResolvedValue({
      ideas: [{ keyword: "invoice template", impressions: 40 }],
    });
    serve({
      "https://mine.com/": page("Mine | Expense tracking app"),
      "https://rival.com/": page(
        "Rival | Expense tracking apps",
        "Free invoice templates",
        "Payroll for small teams",
      ),
      "https://other.com/": page("Other", "Payroll for small teams"),
    });
    const gap = await FreeResearchService.keywordGap(project, [
      "rival.com",
      "other.com",
    ]);

    expect(gap.missing).toEqual([
      {
        topic: "Payroll for small teams",
        sources: [
          { domain: "rival.com", url: "https://rival.com/" },
          { domain: "other.com", url: "https://other.com/" },
        ],
        match: null,
      },
    ]);
    expect(gap.shared.map((row) => [row.topic, row.match?.text])).toEqual([
      ["Expense tracking apps", "Expense tracking app"],
      ["Free invoice templates", "invoice template"],
    ]);
  });

  it("leaves out a competitor's template and legal pages", async () => {
    const guide = "https://rival.com/guide";
    const pricing = "https://rival.com/pricing";
    const refunds = "https://rival.com/legal/refunds";
    serve({
      "https://mine.com/": page("Mine"),
      "https://rival.com/sitemap.xml": sitemap(guide, pricing, refunds),
      "https://rival.com/": page("Rival", "Join our newsletter"),
      [guide]: page("Rival", "Join our newsletter", "1. Import bank data"),
      [pricing]: page("Rival", "Join our newsletter", "Team plans"),
      [refunds]: page("Rival", "3. When refunds arrive"),
    });
    const { missing } = await FreeResearchService.keywordGap(project, [
      "rival.com",
    ]);
    expect(missing.map((row) => row.topic)).toEqual([
      "Import bank data",
      "Team plans",
    ]);
  });

  it("still compares pages when Search Console isn't connected", async () => {
    mocks.ideas.mockRejectedValue(new GscNotConnectedError("project"));
    serve({
      "https://mine.com/": page("Mine"),
      "https://rival.com/": page("Rival", "Payroll for small teams"),
    });
    const gap = await FreeResearchService.keywordGap(project, ["rival.com"]);
    expect(gap.searchConsoleConnected).toBe(false);
    expect(gap.missing).toHaveLength(1);
  });
});

describe("FreeResearchService.domainOverview", () => {
  it("reports the sitemap, the largest sections and the pages it read", async () => {
    mocks.backlinks.mockResolvedValue({
      selected: { status: "ready", referringDomains: 12 },
    });
    serve({
      "https://rival.com/": page("Rival"),
      "https://rival.com/sitemap.xml": sitemap(
        "https://rival.com/blog/one",
        "https://rival.com/blog/two",
        "https://rival.com/help/start",
      ),
      "https://rival.com/blog/one": page("Post one"),
    });
    const site = await FreeResearchService.domainOverview(project, "rival.com");
    expect(site).toMatchObject({
      sitemap: "found",
      sitemapPages: 3,
      sections: [
        { path: "/blog", pages: 2 },
        { path: "/help", pages: 1 },
      ],
      referringDomains: 12,
      isOwnSite: false,
    });
    expect(site.pages.map(({ title }) => title)).toEqual(["Rival", "Post one"]);
  });

  it("never requests a page robots.txt disallows", async () => {
    serve({
      "https://rival.com/robots.txt": "User-agent: *\nDisallow: /private",
      "https://rival.com/": `${page("Rival")}<a href="/private/plan">Plan</a><a href="/open">Open</a>`,
      "https://rival.com/open": page("Open"),
    });
    await FreeResearchService.domainOverview(project, "rival.com");
    expect(requested()).toContain("https://rival.com/open");
    expect(requested()).not.toContain("https://rival.com/private/plan");
  });

  it("keeps a site it read, and retries one that didn't answer", async () => {
    serve({});
    const down = await FreeResearchService.domainOverview(project, "rival.com");
    expect(down.problem).toBe("unreachable");

    serve({ "https://rival.com/": page("Rival") });
    const up = await FreeResearchService.domainOverview(project, "rival.com");
    expect(up.problem).toBeNull();

    fetchMock.mockClear();
    await FreeResearchService.domainOverview(project, "rival.com");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
