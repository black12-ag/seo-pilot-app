## How it works

1. [Connect Search Console](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SELF_HOSTING_GOOGLE_SEARCH_CONSOLE.md) to your project.
2. Open **Rank Tracking**, add your domain and pick **Search Console** as the data source.
3. Add keywords, or pick them from the queries your site already gets.

The last 30 days fill in right away. After that, the built-in scheduler adds one new day each day. **Refresh from Search Console** fetches any days still missing, and it is free.

## What the position means

- **Position** is Google's average position over that day's impressions, to one decimal. It is not a single live check.
- A keyword has a position only on days your site was shown for it. Other days show "no impr."
- Search Console data is about 2 to 3 days behind. Only final days are stored.
- You can limit a tracker to one country, and to desktop, mobile or both. Tablet searches are left out.

## Honest limits

- **Rankings come from Search Console data, not from scraping Google.** SEO Pilot never scrapes Google.
- It covers only sites you have verified in Search Console. It cannot track a competitor's rankings.
- It is a daily average, so it will not always match a search you run yourself.
- Live rank checks for other sites and local map rankings have no free and legitimate source. They need the optional DataForSEO key. See [pricing](/pricing).

## For AI agents

Over [SEO Pilot's MCP server](/docs/mcp), `create_rank_tracker` with `source: "gsc"` creates a free tracker and `run_rank_tracker` refreshes it.

## Read more

- [Free rankings and keyword ideas guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/FREE_RANKINGS.md)
- [Keyword research from Search Console](/features/keyword-research)
- [Install SEO Pilot](/docs/self-hosting)
