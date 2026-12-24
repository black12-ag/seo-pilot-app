## What you get

- The queries your site gets impressions for, with impressions, clicks, CTR, average position and the best-ranking page.
- A **Striking distance** tab with the queries at positions 5 to 20, where a better page most often reaches page one.
- Select queries to save them to Saved Keywords. They also appear in Keyword Clusters.

First [connect Search Console](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SELF_HOSTING_GOOGLE_SEARCH_CONSOLE.md) to your project.

## Keyword Gap without a key

Keyword Gap reads public pages with SEO Pilot's own crawler: up to 20 pages of each site, following robots.txt. It compares the titles and headings on up to three competitors' pages with your own pages and Search Console queries, and lists the topics only they cover. It shows what they write about, not what they rank for.

## Honest limits

- **Impressions are not search volume.** They count how often your site was shown.
- **Only queries your site appeared for are listed.** It cannot suggest keywords your site has never been shown for.
- **No keyword difficulty.** Search volume, keyword difficulty and other sites' rankings need the optional DataForSEO key. See [pricing](/pricing).
- It covers only sites you have verified in Search Console.

## For AI agents

Over [SEO Pilot's MCP server](/docs/mcp), `get_search_console_keyword_ideas` returns these keyword ideas. The [GSC Quick Wins skill](/docs/skills/gsc-quick-wins) finds the striking-distance queries, the page that ranks for each, and the fix.

## Read more

- [Free rankings and keyword ideas guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/FREE_RANKINGS.md)
- [Rank tracking from Search Console](/features/rank-tracking)
- [Install SEO Pilot](/docs/self-hosting)
