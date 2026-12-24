## What SEO Pilot replaces

| The job                               | How SEO Pilot does it                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Auditing your site                    | [Its own crawler](/features/site-audit) reports more than 40 kinds of issue and saves each audit |
| Tracking your own rankings            | [Daily average position](/features/rank-tracking) for each keyword, from your Search Console     |
| Finding keywords you already show for | [Search Console queries](/features/keyword-research) with impressions, clicks, CTR and position  |
| Seeing which sites link to you        | [Referring domains](/features/backlinks) from Common Crawl's public web graph                    |
| Checking if AI tools name your brand  | [Tracked prompts](/features/ai-visibility) asked through your own AI login                       |

All of these work with no paid key, on your own server.

## What it does not replace

- **A link index of the whole web.** SEO Pilot's free backlinks are domain-level, sampled and a few months old. There is no anchor text, no single links and no new and lost links.
- **A keyword database.** There is no search volume or keyword difficulty without the optional DataForSEO key.
- **Competitor research.** There are no competitor rankings, traffic estimates or ranked keywords for free.
- **Rank checks for any site.** Free rank tracking covers only sites you have verified in Search Console.

If your work is researching other people's sites and links every day, a paid suite with its own index will serve you better.

## With the optional DataForSEO key

A [DataForSEO key](/pricing) adds search volume and keyword difficulty, competitor discovery, link-level backlinks, live rank checks for other sites and local map rankings. It is pay-as-you-go, and DataForSEO bills you directly. The data is DataForSEO's. It is not the Ahrefs index.

## Who SEO Pilot suits

- You work mostly on your own site, or a few sites you have verified in Search Console.
- You want your SEO data on your own server.
- You would rather not pay a monthly subscription for numbers that already live in your Google account.
- You want Claude Code, Codex or another agent to [work with your SEO data over MCP](/docs/mcp).

## Try it

```sh
curl -fsSL https://raw.githubusercontent.com/black12-ag/seo-pilot-app/main/scripts/install.sh | sh
```

You need Docker, Git and about 2 GB of free memory. See the [install guide](/docs/self-hosting) and [what is free](/pricing).

Ahrefs is a trademark of its owner. SEO Pilot is an independent open-source project and is not affiliated with Ahrefs.
