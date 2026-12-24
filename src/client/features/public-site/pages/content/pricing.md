## Free: the software

SEO Pilot costs nothing. The code is MIT-licensed, and your own copy needs no license key and has no subscription. These work with no paid key:

| Feature                                                          | Where the data comes from                     |
| ---------------------------------------------------------------- | --------------------------------------------- |
| [Site audit](/features/site-audit)                               | SEO Pilot's own crawler                       |
| Search Console and Analytics reports                             | Your Google account                           |
| [Rank tracking](/features/rank-tracking) for your own site       | Your Search Console                           |
| [Keyword ideas](/features/keyword-research) for your own site    | Your Search Console                           |
| [Backlinks](/features/backlinks), as referring domains           | Common Crawl's public web graph               |
| [AI visibility](/features/ai-visibility), SAM and content drafts | Your own signed-in `agy`, `claude` or `codex` |
| [MCP server](/docs/mcp) and built-in [skills](/docs/skills)      | Your own install                              |

## Free, with your own Google key

Some features use Google's own services. You create the login or key in your own Google Cloud account, and Google sets the limits.

- **Search Console and Analytics.** One free Google login that you create for your copy of SEO Pilot. See the [Search Console guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SELF_HOSTING_GOOGLE_SEARCH_CONSOLE.md).
- **Page speed in audits.** A free `PAGESPEED_API_KEY` for Google PageSpeed Insights. Without it, the rest of the audit still runs.
- **Continue with Google** on the sign-in page. Optional. See the [Google sign-in guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/GOOGLE_SIGN_IN.md).

## Optional, pay-as-you-go

You add these only if you want them, with your own account at each service. Each service bills you directly.

- **A DataForSEO key** adds search volume and keyword difficulty, competitor discovery, link-level backlinks, live rank checks for other sites, local map rankings and AI answer tracking. Without it, those pages stay in the menu marked **Optional**, show no numbers and charge nothing. See the [DataForSEO guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/DATAFORSEO_API_KEY.md).
- **An OpenRouter key** runs SAM and content drafts through OpenRouter, paid per use, instead of your own AI login. You can switch between the two in Settings at any time. See the [AI engine guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/AI_ENGINE.md).

## What hosting needs

SEO Pilot runs on a computer or server that you provide:

- Docker with the `docker compose` command, and Git.
- About 2 GB of free memory, or 4 GB if you also run AI on your own login.
- Optional: your own domain with HTTPS. The guide uses a free Cloudflare Tunnel.
- For backlinks: the monthly Common Crawl command downloads about 8.5 GB and needs about 1 GB of free disk while it runs.

The [install guide](/docs/self-hosting) has the one-command install.

## Your AI plan

AI on your own login has no per-call price in SEO Pilot. Your provider's plan and limits still apply. A subscription login is for your own use: check your provider's terms, and don't serve paying customers from one.
