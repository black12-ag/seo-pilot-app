import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ env: {} }));
vi.mock("@/server/features/audit/services/CrawlerCredentialService", () => ({
  CrawlerCredentialService: {
    resolveCrawlerAccess: async () => null,
    openCrawlerAccess: async () => null,
  },
}));
vi.mock("@/server/lib/public-dns", () => ({
  resolvePublicDnsRecords: async () => ({ status: 0, answers: [] }),
}));

import { PageSourceService } from "./PageSourceService";

const PAGE = `<!doctype html>
<html><head>
<title>Pricing &amp; plans</title>
<meta name="Description" content="What it costs.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="/pricing">
<script type="application/ld+json">{"@graph":[{"@type":"Organization"},{"@type":["WebPage","FAQPage"]}]}</script>
<script type="application/ld+json">{oops}</script>
</head><body>
<svg><title>Icon</title></svg>
<h1>Our <em>prices</em></h1>
<h2><a href="/buy">Buy now</a></h2>
<!-- <h2>Hidden</h2> -->
<a href="https://other.test/" rel="nofollow"><img src="x.png" alt="Partner"></a>
</body></html>`;

const fetchMock = vi.fn<typeof fetch>();
const html = (
  body: string,
  status = 200,
  headers: Record<string, string> = {},
) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", ...headers },
  });
const redirect = (location: string) =>
  new Response(null, { status: 301, headers: { location } });
const view = (url = "example.com/pricing") =>
  PageSourceService.getPageSource({
    organizationId: "organization",
    projectId: "project",
    url,
  });

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("PageSourceService.getPageSource", () => {
  it("locates each SEO element at its exact place in the source", async () => {
    fetchMock.mockResolvedValueOnce(html(PAGE));
    const page = await view();
    if (page.status !== "ok") throw new Error("Expected the page");
    expect(page.html).toBe(PAGE);
    expect(
      page.marks.map((mark) => [
        mark.kind,
        mark.tag,
        mark.label,
        PAGE.slice(mark.start, mark.end),
      ]),
    ).toEqual([
      ["title", null, "Pricing & plans", "<title>Pricing &amp; plans</title>"],
      [
        "description",
        null,
        "What it costs.",
        '<meta name="Description" content="What it costs.">',
      ],
      [
        "robots",
        null,
        "index,follow",
        '<meta name="robots" content="index,follow">',
      ],
      ["canonical", null, "/pricing", '<link rel="canonical" href="/pricing">'],
      [
        "schema",
        null,
        "Organization, WebPage, FAQPage",
        expect.stringMatching(/^<script.*@graph.*<\/script>$/),
      ],
      [
        "schema",
        "Invalid",
        "This block isn't valid JSON",
        '<script type="application/ld+json">{oops}</script>',
      ],
      ["heading", "H1", "Our prices", "<h1>Our <em>prices</em></h1>"],
      ["heading", "H2", "Buy now", '<h2><a href="/buy">Buy now</a></h2>'],
      ["link", "Internal", "Buy now", '<a href="/buy">Buy now</a>'],
      [
        "link",
        "External, nofollow",
        "Partner",
        expect.stringMatching(/^<a href="https:\/\/other.*<\/a>$/),
      ],
    ]);
  });

  it("follows redirects and reports the page that finally answered", async () => {
    fetchMock
      .mockResolvedValueOnce(redirect("https://www.example.com/pricing"))
      .mockResolvedValueOnce(
        html("<h1>Gone</h1>", 404, { "x-robots-tag": "noindex" }),
      );
    expect(await view()).toMatchObject({
      status: "ok",
      url: "https://www.example.com/pricing",
      redirects: ["https://example.com/pricing"],
      httpStatus: 404,
      robotsHeader: "noindex",
    });
  });

  it("refuses internal addresses, typed or reached through a redirect", async () => {
    await expect(view("http://169.254.169.254/")).rejects.toMatchObject({
      code: "CRAWL_TARGET_BLOCKED",
    });
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce(redirect("http://127.0.0.1:8080/admin"));
    await expect(view()).rejects.toMatchObject({
      code: "CRAWL_TARGET_BLOCKED",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("says why there is no source to show", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect(await view()).toMatchObject({ reason: "unreachable" });

    // What the standalone crawl gateway answers for a site it can't reach.
    fetchMock.mockResolvedValueOnce(
      new Response(new TextEncoder().encode("Crawl fetch failed"), {
        status: 502,
      }),
    );
    expect(await view()).toMatchObject({ reason: "unreachable" });

    fetchMock.mockResolvedValueOnce(
      new Response("%PDF", { headers: { "content-type": "application/pdf" } }),
    );
    expect(await view()).toMatchObject({ reason: "not_html" });

    fetchMock.mockImplementation(async () => redirect("/loop"));
    expect(await view()).toMatchObject({ reason: "too_many_redirects" });
  });

  it("stops reading a page at the size limit and says so", async () => {
    fetchMock.mockResolvedValueOnce(html("<p>x</p>".repeat(200_000)));
    const page = await view();
    if (page.status !== "ok") throw new Error("Expected the page");
    expect(page.truncated).toBe(true);
    expect(page.html.length).toBe(1024 * 1024);
  });
});
