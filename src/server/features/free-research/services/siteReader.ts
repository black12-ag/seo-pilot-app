import { waitUntil } from "cloudflare:workers";
import { sort } from "remeda";
import { findPageMarks } from "@/server/features/page-source/services/pageMarks";
import { discoverUrls, parseRobotsTxt } from "@/server/lib/audit/discovery";
import { MAX_HTML_BYTES, readTextUpTo } from "@/server/lib/audit/html-response";
import {
  isCrawlableUrl,
  normalizeAndValidateStartUrl,
  resolveStartUrlRedirects,
} from "@/server/lib/audit/url-policy";
import {
  canonicalUrlKey,
  getOrigin,
  isAuditablePageUrl,
  isSameOrigin,
} from "@/server/lib/audit/url-utils";
import { auditRequestHeaders } from "@/server/lib/audit/web-bot-auth";
import { publicFetch } from "@/server/lib/public-fetch";
import { buildCacheKey, getCached, setCached } from "@/server/lib/r2-cache";
import {
  siteSnapshotSchema,
  type SiteSnapshot,
} from "@/types/schemas/freeResearch";

const CACHE_SECONDS = 24 * 60 * 60;
const MAX_PAGES = 20;
const MAX_HEADINGS = 40;
const MAX_SECTIONS = 10;
const PAGES_AT_ONCE = 4;
const PAGE_TIMEOUT_MS = 10_000;
// A proxy in front of the app usually gives up at 60 seconds.
const DISCOVERY_BUDGET_MS = 20_000;
const READ_BUDGET_MS = 40_000;
// discoverUrls stops at 20 times this many addresses.
const DISCOVERY_PAGES = 100;
const SITEMAP_LIMIT = DISCOVERY_PAGES * 20;

type SitePage = SiteSnapshot["pages"][number];

async function readPage(url: string) {
  try {
    const response = await publicFetch(url, {
      headers: {
        Accept: "text/html,application/xhtml+xml",
        ...(await auditRequestHeaders(url, null)),
      },
      redirect: "manual",
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    const type = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!response.ok || !/text\/html|application\/xhtml\+xml/.test(type)) {
      await response.body?.cancel();
      return null;
    }
    const html = await readTextUpTo(response, MAX_HTML_BYTES);
    const { marks } = findPageMarks(html, url);
    const first = (kind: string) =>
      marks.find((mark) => mark.kind === kind)?.label ?? "";
    const page: SitePage = {
      url,
      title: first("title"),
      description: first("description"),
      headings: marks
        .filter(({ tag, label }) => label && (tag === "H1" || tag === "H2"))
        .slice(0, MAX_HEADINGS)
        .map(({ label }) => label),
    };
    const links = marks.flatMap((mark) =>
      mark.kind === "link" && mark.url && isSameOrigin(mark.url, url)
        ? [mark.url]
        : [],
    );
    return { page, links };
  } catch {
    // Timeouts and network errors: this page is skipped.
    return null;
  }
}

const depth = (url: string) =>
  new URL(url).pathname.split("/").filter(Boolean).length;

/** The main pages sit closest to the root, so they are read first. */
function shallowestFirst(urls: string[]) {
  return sort(urls, (a, b) => depth(a) - depth(b));
}

function largestSections(urls: string[]) {
  const counts = new Map<string, number>();
  for (const url of urls) {
    const [folder, ...rest] = new URL(url).pathname.split("/").filter(Boolean);
    if (!folder || rest.length === 0) continue;
    counts.set(`/${folder}`, (counts.get(`/${folder}`) ?? 0) + 1);
  }
  return sort(
    [...counts].map(([path, pages]) => ({ path, pages })),
    (a, b) => b.pages - a.pages,
  ).slice(0, MAX_SECTIONS);
}

/** Null when the site was too slow, so its robots.txt rules aren't known. */
async function discover(origin: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), DISCOVERY_BUDGET_MS);
  });
  const found = await Promise.race([
    discoverUrls(origin, DISCOVERY_PAGES).catch(() => null),
    timeout,
  ]);
  clearTimeout(timer);
  return found;
}

async function crawlSite(domain: string): Promise<SiteSnapshot> {
  const deadline = Date.now() + READ_BUDGET_MS;
  const start = await normalizeAndValidateStartUrl(domain);
  const { url: home } = await resolveStartUrlRedirects(start);
  const origin = getOrigin(home);
  const found = await discover(origin);
  const { urls, robotsText, sitemap } = found ?? {
    urls: [],
    robotsText: null,
    sitemap: "unknown" as const,
  };
  const robots = parseRobotsTxt(origin, robotsText);
  const readable = (url: string) =>
    isCrawlableUrl(url) && isAuditablePageUrl(url) && robots.isAllowed(url);

  const homeAllowed = readable(home);
  const homePage = found && homeAllowed ? await readPage(home) : null;
  // Filters and tracking make many addresses of one page.
  const pageKey = (url: string) => canonicalUrlKey(url.split("?")[0] ?? url);
  const seen = new Set([pageKey(home)]);
  const candidates = [...shallowestFirst(urls), ...(homePage?.links ?? [])];
  const queue = candidates.filter((url) => {
    const key = pageKey(url);
    if (seen.has(key) || !readable(url)) return false;
    seen.add(key);
    return true;
  });

  const pages = homePage ? [homePage.page] : [];
  while (
    queue.length > 0 &&
    pages.length < MAX_PAGES &&
    Date.now() < deadline
  ) {
    const batch = queue.splice(
      0,
      Math.min(PAGES_AT_ONCE, MAX_PAGES - pages.length),
    );
    const read = await Promise.all(batch.map(readPage));
    pages.push(...read.flatMap((result) => (result ? [result.page] : [])));
  }

  return {
    domain,
    readAt: new Date().toISOString(),
    sitemap,
    sitemapPages: urls.length,
    sitemapLimit: SITEMAP_LIMIT,
    sections: largestSections(urls),
    pages,
    problem: pages.length > 0 ? null : homeAllowed ? "unreachable" : "robots",
  };
}

/**
 * Reads up to 20 of a site's public pages with our own crawler: free, and only
 * where its robots.txt allows. The result is public data, kept for a day.
 */
export async function readSite(domain: string): Promise<SiteSnapshot> {
  const cacheKey = await buildCacheKey("free-research:site", { domain });
  const cached = siteSnapshotSchema.safeParse(await getCached(cacheKey));
  if (cached.success) return cached.data;
  const snapshot = await crawlSite(domain);
  // A site that didn't answer may answer the next time.
  if (!snapshot.problem) {
    waitUntil(
      setCached(cacheKey, snapshot, CACHE_SECONDS).catch((error) => {
        console.error("free-research.cache-write failed:", error);
      }),
    );
  }
  return snapshot;
}
