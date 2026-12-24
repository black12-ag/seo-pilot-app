## What it checks

The audit reports more than 40 kinds of issue, including:

- Broken internal links, pages that return an error, redirect chains and redirect loops
- Missing, duplicate, too long or too short titles and meta descriptions
- Missing or multiple H1 headings, and heading levels that skip
- Conflicting canonical signals, noindex pages and indexable pages missing from the sitemap
- Thin content, duplicate page content, orphan pages and pages deep in the site structure
- Images missing alt text
- Missing or broken structured data (JSON-LD) and missing social sharing tags
- Pages served over HTTP, invalid hreflang tags and slow server response

Each issue names the pages it was found on and says how to fix it.

## Evidence you can compare

Every audit is saved. Choose an earlier audit as the baseline to compare its evidence with a later run. Only audits with compatible settings, and pages checked in both runs, can be compared.

## Honest limits

- **It reads the HTML your server sends.** JavaScript rendering is optional and needs a Cloudflare deployment with Browser Run or a `CONTEXT_API_KEY`, and provider charges may apply. Without it, the audit flags pages whose content may require JavaScript.
- **It follows robots.txt.** The crawler identifies itself as `SEO-Pilot-Audit/1.0`. If your site or firewall blocks it, the audit says the crawler was blocked.
- **Page speed needs a free Google key.** Speed scores come from Google PageSpeed Insights and need your own free `PAGESPEED_API_KEY`. A lab run can't measure interaction time, so that value stays empty.
- **Scheduled audits start off.** The person who runs the server sets a limit policy before anyone can schedule a recurring audit. See the [recurring audits guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/recurring-audits.md).

## For AI agents

Over [SEO Pilot's MCP server](/docs/mcp), `run_site_audit` starts an audit, and `get_audit_pages` and `get_audit_issues` read the results. The [SEO Audit skill](/docs/skills/seo-audit) turns them into a short report.

## Read more

- [Install SEO Pilot](/docs/self-hosting)
- [What is free and what is optional](/pricing)
