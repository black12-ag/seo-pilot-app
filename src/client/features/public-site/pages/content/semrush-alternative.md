## Where SEO Pilot is enough

- **Site audits.** [SEO Pilot's own crawler](/features/site-audit) reports more than 40 kinds of issue and saves each audit so you can compare runs.
- **Your own rankings.** [Rank tracking](/features/rank-tracking) shows Google's average position for each keyword, each day, from your Search Console.
- **Keywords you already show for.** [Keyword research](/features/keyword-research) lists your Search Console queries, with a tab for positions 5 to 20.
- **Who links to you.** [Backlinks](/features/backlinks) lists referring domains from Common Crawl.
- **AI visibility.** [Tracked prompts](/features/ai-visibility) are asked through your own AI login.
- **Reports and an assistant.** Search Console and Analytics reports, reports you can share by link, and SAM, an assistant that runs on your own AI.

All of these work with no paid key, on your own server.

## Where it is not

- **Search volume needs a paid key.** Search Console shows impressions for your own site, which is not search volume. Search volume and keyword difficulty need the optional DataForSEO key.
- **No competitor traffic or rankings for free.** SEO Pilot has no index of the whole web.
- **No advertising or social media tools.** SEO Pilot is for organic search and AI search.
- **Backlinks are domain-level.** The free data is sampled and a few months old, with no anchor text or single links.
- **AI visibility has no live web search.** Free answers come from what the model knows, not from the answers people see in ChatGPT, Gemini and other apps.

If you need market-wide keyword and competitor data every day, a paid suite will serve you better.

## With the optional DataForSEO key

A [DataForSEO key](/pricing) adds search volume and keyword difficulty, competitor discovery, link-level backlinks, live rank checks for other sites and local map rankings. It is pay-as-you-go, and DataForSEO bills you directly. The data is DataForSEO's. It is not Semrush's database.

## Who SEO Pilot suits

- You look after your own site, or a few sites you have verified in Search Console.
- You want your data on your own server, under an MIT license.
- You want no monthly subscription.
- You want an AI agent to run audits and read your Search Console data through [an MCP server](/docs/mcp) and ready-made [skills](/docs/skills).

## Try it

```sh
curl -fsSL https://raw.githubusercontent.com/black12-ag/seo-pilot-app/main/scripts/install.sh | sh
```

You need Docker, Git and about 2 GB of free memory. See the [install guide](/docs/self-hosting) and [what is free](/pricing).

Semrush is a trademark of its owner. SEO Pilot is an independent open-source project and is not affiliated with Semrush.
