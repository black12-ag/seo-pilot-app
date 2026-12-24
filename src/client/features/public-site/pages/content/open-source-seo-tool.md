## What it does

- **[Site audit](/features/site-audit).** SEO Pilot's own crawler reads your pages and keeps each check as dated evidence you can compare later.
- **[Rank tracking](/features/rank-tracking).** Your real average Google position for each keyword, each day, from your own Search Console.
- **[Keyword research](/features/keyword-research).** The queries your site already shows up for, with impressions, clicks, CTR and position.
- **[Backlinks](/features/backlinks).** Which sites link to you and your competitors, from Common Crawl's free public web graph.
- **[AI visibility](/features/ai-visibility).** Asks your tracked prompts through your own AI login and records whether your brand is named.
- **[MCP server and skills](/docs/mcp).** Connect Claude Code, Codex or another MCP client to your own install.

It also has Search Console and Google Analytics reports, content drafts, reports you can share by link, and SAM, an assistant that runs on your own AI.

## What open source means here

The code is on [GitHub](https://github.com/black12-ag/seo-pilot-app) under the MIT license. You can read it, change it and run your own copy. Your own copy needs no license key and has no subscription.

Your projects and results are stored on your own server. SEO Pilot sends data to an outside service, such as Google or your AI provider, only when a feature needs it. The [privacy page](/privacy) lists each one.

## What works with no paid key

Site audits, Search Console and Analytics reports, rank tracking and keyword ideas for your own site, Common Crawl backlinks, and AI visibility on your own AI login.

## What it does not do for free

SEO Pilot has no index of the whole web. These need an optional DataForSEO key, which is pay-as-you-go:

- Search volume and keyword difficulty
- Competitor discovery, and other sites' rankings and traffic
- Link-level backlinks
- Live rank checks for other sites
- Local map rankings
- AI answers as people see them in ChatGPT, Gemini and other apps

Without the key, those pages stay in the menu marked **Optional** and never show made-up numbers. See [pricing](/pricing).

## Install it

One command on any computer with Docker:

```sh
curl -fsSL https://raw.githubusercontent.com/black12-ag/seo-pilot-app/main/scripts/install.sh | sh
```

You need Docker, Git and about 2 GB of free memory. The [install guide](/docs/self-hosting) covers your own domain, updates and backups.

## Compare

- [SEO Pilot as an Ahrefs alternative](/alternatives/ahrefs)
- [SEO Pilot as a Semrush alternative](/alternatives/semrush)
