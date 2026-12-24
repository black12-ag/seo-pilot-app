import ahrefsAlternative from "./content/ahrefs-alternative.md?raw";
import aiVisibility from "./content/ai-visibility.md?raw";
import backlinks from "./content/backlinks.md?raw";
import keywordResearch from "./content/keyword-research.md?raw";
import mcp from "./content/mcp.md?raw";
import openSourceSeoTool from "./content/open-source-seo-tool.md?raw";
import pricing from "./content/pricing.md?raw";
import rankTracking from "./content/rank-tracking.md?raw";
import selfHosting from "./content/self-hosting.md?raw";
import semrushAlternative from "./content/semrush-alternative.md?raw";
import siteAudit from "./content/site-audit.md?raw";

/** A public marketing or docs page, written as Markdown in ./content. */
export type PublicPage = {
  path: string;
  /** The <title>: at most 60 characters. */
  title: string;
  /** The search description: at most 155 characters. */
  description: string;
  /** The small label above the heading, and the page's place in the site. */
  section: "Product" | "Features" | "Docs" | "Alternatives";
  h1: string;
  lead: string;
  /** Markdown that starts at h2: the page already has its h1. */
  body: string;
  /** The day the text last changed, for the sitemap: YYYY-MM-DD. */
  updated: string;
};

const UPDATED = "2026-12-24";

export const publicPages: PublicPage[] = [
  {
    path: "/open-source-seo-tool",
    title: "Open-source SEO tool you can self-host free — SEO Pilot",
    description:
      "SEO Pilot is a free, MIT-licensed SEO tool you run with Docker: site audits, Search Console rank tracking, backlinks and AI visibility. No subscription.",
    section: "Product",
    h1: "The open-source SEO tool you host yourself",
    lead: "SEO Pilot is free, MIT-licensed SEO software. You run your own copy with Docker, connect your own Google account, and keep every number on your own server.",
    body: openSourceSeoTool,
    updated: UPDATED,
  },
  {
    path: "/pricing",
    title: "SEO Pilot pricing: free, with optional paid data",
    description:
      "SEO Pilot has no subscription. See what is free, what needs your own free Google key, and which optional data is pay-as-you-go from DataForSEO.",
    section: "Product",
    h1: "SEO Pilot pricing: free, with optional paid data",
    lead: "SEO Pilot is free and MIT-licensed. You pay for your own hosting, and for an outside data or AI service only if you choose to add one.",
    body: pricing,
    updated: UPDATED,
  },
  {
    path: "/features/rank-tracking",
    title: "Free open-source rank tracker from Search Console data",
    description:
      "Track your real average Google position per keyword, every day, from your own Search Console. Self-hosted, free, no scraping and no paid SERP API.",
    section: "Features",
    h1: "Free rank tracking from your own Search Console",
    lead: "SEO Pilot tracks your real average Google position for each keyword, each day. The numbers come from your own Google Search Console, so it is free and it never scrapes Google.",
    body: rankTracking,
    updated: UPDATED,
  },
  {
    path: "/features/site-audit",
    title: "Free, open-source SEO site audit tool — SEO Pilot",
    description:
      "Crawl your site with SEO Pilot's own crawler and keep each check as dated evidence. Self-hosted and free. Page speed needs a free Google PageSpeed key.",
    section: "Features",
    h1: "Free site audit with SEO Pilot's own crawler",
    lead: "SEO Pilot crawls your site with its own crawler, lists what it found on each page, and keeps every audit as evidence you can compare later. It needs no account and no paid key.",
    body: siteAudit,
    updated: UPDATED,
  },
  {
    path: "/features/ai-visibility",
    title: "Open-source AI visibility tracker you host yourself",
    description:
      "Ask tracked prompts through your own AI login and see if your brand is named and which links are given. Free and self-hosted, with honest limits.",
    section: "Features",
    h1: "AI visibility tracking on your own AI login",
    lead: "SEO Pilot asks your tracked prompts through your own signed-in agy, claude or codex. It records whether your brand and competitors are named and which links are given, and it costs no credits.",
    body: aiVisibility,
    updated: UPDATED,
  },
  {
    path: "/features/backlinks",
    title: "Free backlink checker built on Common Crawl — SEO Pilot",
    description:
      "See which sites link to you and your competitors from Common Crawl's free web graph. Domain-level, refreshed with one monthly command, no key needed.",
    section: "Features",
    h1: "Free backlinks from Common Crawl",
    lead: "SEO Pilot shows which sites link to your site and your competitors, from Common Crawl's free public web graph. It needs no account and no key.",
    body: backlinks,
    updated: UPDATED,
  },
  {
    path: "/features/keyword-research",
    title: "Free keyword ideas from your Search Console — SEO Pilot",
    description:
      "List the queries your site already shows for, with impressions, clicks, CTR and position. The striking-distance tab shows positions 5 to 20.",
    section: "Features",
    h1: "Free keyword ideas from your own Search Console",
    lead: "Keyword Research lists the queries your site already shows up for in Google, with impressions, clicks, CTR, average position and the best-ranking page.",
    body: keywordResearch,
    updated: UPDATED,
  },
  {
    path: "/docs/mcp",
    title: "SEO MCP server for Claude Code and Codex — SEO Pilot",
    description:
      "Connect Claude Code, Codex or another MCP client to your own SEO Pilot. Audits, Search Console data, rank tracking and skills, on your server.",
    section: "Docs",
    h1: "Connect an AI agent to SEO Pilot's MCP server",
    lead: "Every SEO Pilot install has its own MCP server. Connect Claude Code, Codex or another MCP client, and your agent can work with your projects, audits, Search Console data and skills.",
    body: mcp,
    updated: UPDATED,
  },
  {
    path: "/docs/self-hosting",
    title: "Self-host SEO Pilot with Docker: install guide",
    description:
      "Install SEO Pilot on any computer or server with Docker in one command. Covers requirements, your own domain, Google sign-in, updates and backups.",
    section: "Docs",
    h1: "Self-host SEO Pilot with Docker",
    lead: "One command installs SEO Pilot on any computer or server with Docker. This guide covers what you need, the first sign-in, your own domain, updates and backups.",
    body: selfHosting,
    updated: UPDATED,
  },
  {
    path: "/alternatives/ahrefs",
    title: "Free, open-source Ahrefs alternative you self-host",
    description:
      "What SEO Pilot replaces from Ahrefs for free and what it does not: audits, your own rankings and referring domains, yes. A full link index, no.",
    section: "Alternatives",
    h1: "A free, open-source Ahrefs alternative for your own site",
    lead: "Ahrefs is a paid, hosted SEO suite, best known for its index of backlinks and keywords across the web. SEO Pilot is free software you host yourself. It replaces part of that work for your own site, and not the rest.",
    body: ahrefsAlternative,
    updated: UPDATED,
  },
  {
    path: "/alternatives/semrush",
    title: "Free, open-source Semrush alternative you self-host",
    description:
      "An honest look at SEO Pilot next to Semrush: free audits, Search Console rankings and AI visibility on your server. Search volume needs a paid key.",
    section: "Alternatives",
    h1: "A free, open-source Semrush alternative for your own site",
    lead: "Semrush is a paid, hosted marketing suite, best known for keyword and competitor research. SEO Pilot is free software you host yourself. It covers the work on your own site, and not market-wide research.",
    body: semrushAlternative,
    updated: UPDATED,
  },
];
