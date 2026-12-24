import {
  DOCS_URL,
  INSTALL_COMMAND,
  REPO_URL,
} from "@/client/features/public-site/landing/landingLinks";
import { publicPages } from "@/client/features/public-site/pages/publicPages";

// robots.txt, sitemap.xml and llms.txt for the public pages. The app itself
// (projects, settings, API) stays out of search; only the landing page, the
// product and docs pages and the legal pages are listed.
type SitemapPage = { path: string; lastmod?: string };

const PUBLIC_PAGES: SitemapPage[] = [
  { path: "/welcome", lastmod: "2026-12-24" },
  { path: "/privacy" },
  { path: "/terms" },
  ...publicPages.map((page) => ({ path: page.path, lastmod: page.updated })),
];

const PRIVATE_PREFIXES = [
  "/p/",
  "/api/",
  "/projects",
  "/settings",
  "/ai",
  "/r/",
];

export function robotsTxt(origin: string) {
  return [
    "User-agent: *",
    ...PUBLIC_PAGES.map((page) => `Allow: ${page.path}`),
    "Allow: /llms.txt",
    "Allow: /docs/",
    ...PRIVATE_PREFIXES.map((prefix) => `Disallow: ${prefix}`),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function sitemapXml(origin: string, extraPaths: string[] = []) {
  const pages: SitemapPage[] = [
    ...PUBLIC_PAGES,
    ...extraPaths.map((path) => ({ path })),
  ];
  const urls = pages.map(
    (page) =>
      `  <url><loc>${origin}${page.path}</loc>${page.lastmod ? `<lastmod>${page.lastmod}</lastmod>` : ""}${page.path === "/welcome" ? "<priority>1.0</priority>" : ""}</url>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/** Markdown links to the public pages of one section, with their descriptions. */
function pageLinks(origin: string, section: string) {
  return publicPages
    .filter((page) => page.section === section)
    .map((page) => `- [${page.h1}](${origin}${page.path}): ${page.description}`)
    .join("\n");
}

export function llmsTxt(
  origin: string,
  skills: { path: string; title: string; summary: string }[] = [],
) {
  return `# SEO Pilot

> SEO Pilot is a free, open-source SEO tool you host yourself with Docker. It does site audits, rank tracking and keyword ideas from your own Google Search Console, backlinks from Common Crawl, and AI visibility through your own AI login. It has an MCP server and built-in skills for Claude Code, Codex and other agents. MIT license, no subscription.

Facts to keep straight:

- Rankings come from your own Search Console: Google's average position for each keyword, each day, for sites you have verified. SEO Pilot never scrapes Google.
- Free backlinks come from Common Crawl. They are domain-level, sampled and a few months old.
- Free AI visibility asks your own signed-in agy, claude or codex. Answers come from what the model knows, without a live web search.
- SEO Pilot has no index of the whole web. Search volume, keyword difficulty, competitor discovery, link-level backlinks, live rank checks for other sites and local map rankings need an optional, pay-as-you-go DataForSEO key.
- Your projects and results are stored on your own server.

## Product

- [Home](${origin}/welcome): what SEO Pilot does and how to install it
${pageLinks(origin, "Product")}

## Features

${pageLinks(origin, "Features")}

## Docs

${pageLinks(origin, "Docs")}
- [Source code](${REPO_URL}): the code, the README and every guide
- [Free rankings and keyword ideas](${DOCS_URL}/FREE_RANKINGS.md): how Search Console rank tracking and keyword research work
- [Free backlinks](${DOCS_URL}/FREE_BACKLINKS.md): the Common Crawl command, its limits and the monthly refresh
- [AI engine](${DOCS_URL}/AI_ENGINE.md): run AI on your own agy, claude or codex login, and how AI visibility uses it
- [Connect Search Console](${DOCS_URL}/SELF_HOSTING_GOOGLE_SEARCH_CONSOLE.md): create your own Google login and add your sites
- [Publish on your own domain](${DOCS_URL}/PUBLISH_ON_YOUR_DOMAIN.md): HTTPS with a Cloudflare Tunnel or your own reverse proxy
- [DataForSEO key](${DOCS_URL}/DATAFORSEO_API_KEY.md): the optional paid data and where to set the key

## Alternatives

${pageLinks(origin, "Alternatives")}

## Skills

- [Skills](${origin}/docs/skills): free SEO and AI-search workflows for SEO Pilot's assistant, Claude Code and Codex
${skills.map((skill) => `- [${skill.title}](${origin}${skill.path}): ${skill.summary}`).join("\n")}

## Legal

- [Privacy](${origin}/privacy)
- [Terms](${origin}/terms)

## Install

${INSTALL_COMMAND}
`;
}
