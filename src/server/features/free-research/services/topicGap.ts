import { sort } from "remeda";
import { isSimilarEnough, keywordTerms } from "@/shared/keywordClusters";
import type { SiteSnapshot } from "@/types/schemas/freeResearch";

const MIN_TERMS = 2;
/** Longer headings are sentences, not topics. */
const MAX_TERMS = 10;
const MAX_TOPICS = 300;
/** The same text on this many of a site's pages is part of its template. */
const TEMPLATE_PAGES = 3;
/** Pages every site has, whose headings say nothing about its topics. */
const UTILITY_PAGE =
  /\b(?:privacy|terms|legal|refund|cookies?|imprint|log-?in|sign-?(?:in|up)|register|cart|checkout|account)\b/i;

type OwnText = {
  text: string;
  /** The page it's on, or null for a Search Console query. */
  url: string | null;
  impressions: number | null;
};

type Topic = {
  topic: string;
  terms: string[];
  sources: { domain: string; url: string }[];
};

/** "Pricing plans | Example" is about "Pricing plans": the longest part. */
function titleTopic(title: string, languageCode: string) {
  const [topic] = sort(
    title.split(/\s+[|–—·»-]\s+/),
    (a, b) =>
      keywordTerms(b, languageCode).length -
      keywordTerms(a, languageCode).length,
  );
  return topic?.trim() ?? "";
}

function pageTexts(site: SiteSnapshot, languageCode: string) {
  return site.pages.flatMap((page) => {
    const texts = [titleTopic(page.title, languageCode), ...page.headings].map(
      // "3. How refunds work" is about "How refunds work".
      (text) => text.replace(/^\d+[.)]\s+/, ""),
    );
    return [...new Set(texts)].map((text) => ({ text, url: page.url }));
  });
}

function competitorTopics(site: SiteSnapshot, languageCode: string) {
  const texts = pageTexts(site, languageCode);
  const uses = new Map<string, number>();
  for (const { text } of texts) uses.set(text, (uses.get(text) ?? 0) + 1);
  return texts.flatMap(({ text, url }) => {
    const terms = keywordTerms(text, languageCode);
    const isTopic =
      terms.length >= MIN_TERMS &&
      terms.length <= MAX_TERMS &&
      (uses.get(text) ?? 0) < TEMPLATE_PAGES &&
      !UTILITY_PAGE.test(new URL(url).pathname);
    return isTopic
      ? [{ text, terms, source: { domain: site.domain, url } }]
      : [];
  });
}

const domainsOf = (topic: Topic) =>
  new Set(topic.sources.map(({ domain }) => domain)).size;

/**
 * Topics in competitors' titles and headings, split by whether the project's
 * own pages or Search Console queries already cover them.
 */
export function compareTopics(input: {
  own: SiteSnapshot;
  queries: { keyword: string; impressions: number }[];
  competitors: SiteSnapshot[];
  languageCode: string;
}) {
  const { languageCode } = input;
  const ownTexts = [
    ...pageTexts(input.own, languageCode).map(
      ({ text, url }): OwnText => ({ text, url, impressions: null }),
    ),
    ...input.queries.map(
      ({ keyword, impressions }): OwnText => ({
        text: keyword,
        url: null,
        impressions,
      }),
    ),
  ].map((own) => ({ own, terms: keywordTerms(own.text, languageCode) }));

  const topics: Topic[] = [];
  for (const site of input.competitors) {
    for (const { text, terms, source } of competitorTopics(
      site,
      languageCode,
    )) {
      const same = topics.find((topic) => isSimilarEnough(topic.terms, terms));
      if (!same) topics.push({ topic: text, terms, sources: [source] });
      else if (same.sources.every(({ url }) => url !== source.url))
        same.sources.push(source);
    }
  }

  const rows = sort(
    topics,
    (a, b) =>
      domainsOf(b) - domainsOf(a) || b.sources.length - a.sources.length,
  ).map(({ topic, terms, sources }) => ({
    topic,
    sources,
    match:
      ownTexts.find(
        (own) =>
          isSimilarEnough(own.terms, terms) ||
          terms.every((term) => own.terms.includes(term)),
      )?.own ?? null,
  }));
  return {
    missing: rows.filter((row) => !row.match).slice(0, MAX_TOPICS),
    shared: rows.filter((row) => row.match).slice(0, MAX_TOPICS),
  };
}
