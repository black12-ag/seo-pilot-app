## What you get

- The sites that link to your project's site and to the competitors on its Context page.
- Each domain's full referring-domain count, and a list of up to 2,000 of them, those with the most crawled hosts first.
- The page names the Common Crawl release, the months it covers, and when it was published and prepared on your server.

## Honest limits

- **Domain-level.** It lists the sites that link to a domain from at least one page. It has no single links, pages, anchor text or nofollow flags.
- **Sampled.** Common Crawl crawls part of the web, so counts are lower than paid tools find. A small or new site may not appear at all.
- **A few months old.** Each release covers three months of crawls.
- **Your domains only.** It covers each project's site and its saved competitors.

Link-level backlinks, and new and lost links, need the optional DataForSEO key. See [pricing](/pricing).

## Prepare the data

Run one command on the server, from the repository folder:

```sh
docker compose --project-name seo-pilot --env-file deploy/standalone/.env -f deploy/standalone/compose.yaml run --rm --no-deps init nice -n 19 node --max-old-space-size=512 /opt/standalone/free-backlinks.mjs
```

It downloads about 8.5 GB from Common Crawl, needs about 1 GB of free disk and a few hundred MB of memory, and takes 15 to 60 minutes. Common Crawl publishes a new release about once a month, so add the command to cron to refresh it monthly. The [free backlinks guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/FREE_BACKLINKS.md) has the cron line and the options.

## For AI agents

Over [SEO Pilot's MCP server](/docs/mcp), `get_free_backlinks` reads this data. The [Link Prospecting skill](/docs/skills/link-prospecting) uses it.

## Read more

- [Common Crawl web graphs](https://commoncrawl.org/web-graphs)
- [Install SEO Pilot](/docs/self-hosting)
