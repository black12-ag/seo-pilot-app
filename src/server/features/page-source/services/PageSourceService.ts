import { CrawlerCredentialService } from "@/server/features/audit/services/CrawlerCredentialService";
import { MAX_HTML_BYTES, readTextUpTo } from "@/server/lib/audit/html-response";
import { analyzeHtml } from "@/server/lib/audit/page-analyzer";
import { normalizeAndValidateStartUrl } from "@/server/lib/audit/url-policy";
import { auditRequestHeaders } from "@/server/lib/audit/web-bot-auth";
import { publicFetch } from "@/server/lib/public-fetch";
import type { PageSourceResult } from "@/types/schemas/pageSource";
import { findPageMarks } from "./pageMarks";

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 15_000;

/** The saved crawler access for this address's host, as a site audit uses it. */
async function crawlerAccessFor(
  organizationId: string,
  projectId: string,
  url: string,
) {
  const credential = await CrawlerCredentialService.resolveCrawlerAccess(
    organizationId,
    projectId,
    new URL(url).hostname,
  );
  return CrawlerCredentialService.openCrawlerAccess(credential?.sealed);
}

/** Null when the site didn't answer, or stopped before its body was read. */
async function fetchPage(url: string, headers: Record<string, string>) {
  const startedAt = Date.now();
  try {
    const response = await publicFetch(url, {
      headers: { Accept: "text/html,application/xhtml+xml", ...headers },
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const responseTimeMs = Date.now() - startedAt;
    const type = response.headers.get("content-type")?.toLowerCase();
    const location =
      response.status >= 300 && response.status < 400
        ? response.headers.get("location")
        : null;
    const isHtml = !type || /text\/html|application\/xhtml\+xml/.test(type);
    if (location || !isHtml) {
      await response.body?.cancel();
      return { response, responseTimeMs, location, html: null };
    }
    // The crawl gateway reports a site it couldn't reach as an untyped error.
    if (!type && response.status >= 400) {
      await response.body?.cancel();
      return null;
    }
    const html = await readTextUpTo(response, MAX_HTML_BYTES);
    return { response, responseTimeMs, location, html };
  } catch {
    return null;
  }
}

/**
 * The HTML a page's server sends, before any JavaScript runs, with its SEO
 * elements located. Every address, redirects included, passes the crawler's
 * own checks against private and internal hosts first.
 */
async function getPageSource(input: {
  organizationId: string;
  projectId: string;
  url: string;
}): Promise<PageSourceResult> {
  const redirects: string[] = [];
  let url = await normalizeAndValidateStartUrl(input.url);
  while (redirects.length <= MAX_REDIRECTS) {
    const access = await crawlerAccessFor(
      input.organizationId,
      input.projectId,
      url,
    );
    const page = await fetchPage(url, await auditRequestHeaders(url, access));
    if (!page) return { status: "failed", reason: "unreachable", url };
    if (page.location) {
      redirects.push(url);
      url = await normalizeAndValidateStartUrl(
        URL.parse(page.location, url)?.href ?? "",
      );
      continue;
    }
    if (page.html === null)
      return { status: "failed", reason: "not_html", url };

    const { response, responseTimeMs, html } = page;
    const analysis = analyzeHtml(html, url, response.status, responseTimeMs);
    return {
      status: "ok",
      url,
      redirects,
      httpStatus: response.status,
      responseTimeMs,
      robotsHeader: response.headers.get("x-robots-tag"),
      html,
      truncated: new TextEncoder().encode(html).length >= MAX_HTML_BYTES,
      wordCount: analysis.wordCount,
      javascriptShell: analysis.javascriptShell ?? false,
      ...findPageMarks(html, url),
    };
  }
  return { status: "failed", reason: "too_many_redirects", url };
}

export const PageSourceService = { getPageSource } as const;
