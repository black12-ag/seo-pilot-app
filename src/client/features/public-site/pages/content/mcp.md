## Your MCP address

The server is at `/mcp` on your own SEO Pilot address, for example:

```text
https://seo.example.com/mcp
```

It is a remote HTTP MCP server. A client that runs in the cloud must be able to reach this address: `localhost` means its own machine, not yours.

## Connect your agent

1. **Open Agent setup.** Sign in to your SEO Pilot and open `/ai`. The page shows your MCP address.
2. **Copy the setup prompt** and paste it into your agent. It asks the agent to add the server to its own MCP settings and to check the connection. You can also add the address by hand, as a remote HTTP MCP server, in your client's settings.
3. **Sign in.** Use OAuth if your client supports it. Otherwise create an API key in **Settings**, under **API keys**, and store it in the client's secret settings as an `Authorization: Bearer` header.

Treat the key like a password. Never paste it into a chat, a public issue or a file you commit.

An install with accounts turned off needs no key. An install behind Cloudflare Access needs Managed OAuth turned on for its Access application before a client can connect.

## Check that it works

Ask your agent to call `whoami` and `list_projects`. They show which account and which projects the agent can reach. Do not run paid research to test the connection.

## What an agent can do

| Task                                       | Tools                                                                |
| ------------------------------------------ | -------------------------------------------------------------------- |
| See your projects and their saved context  | `list_projects`, `get_project_context`                               |
| Run a site audit and read the results      | `run_site_audit`, `get_audit_pages`, `get_audit_issues`              |
| Read Search Console data and keyword ideas | `get_search_console_performance`, `get_search_console_keyword_ideas` |
| Track rankings from Search Console         | `create_rank_tracker`, `run_rank_tracker`                            |
| Read free backlinks from Common Crawl      | `get_free_backlinks`                                                 |
| List and fetch skills                      | `list_skills`, `get_skill`                                           |

There are more tools than these. Your client lists them all once it is connected. A Search Console rank tracker refreshes for free. A DataForSEO tracker runs only when the agent sets a cost limit.

## Skills

SEO Pilot ships built-in [skills](/docs/skills): step-by-step workflows such as [SEO Audit](/docs/skills/seo-audit), [GSC Quick Wins](/docs/skills/gsc-quick-wins) and [Weekly Brief](/docs/skills/weekly-brief). A connected agent gets them with `list_skills` and `get_skill`. You can also download any skill as a `SKILL.md` file from its page and put it in a folder named after the skill:

```sh
# Claude Code (this project only; use ~/.claude/skills for every project)
mkdir -p .claude/skills/gsc-quick-wins
mv ~/Downloads/SKILL.md .claude/skills/gsc-quick-wins/

# Codex
mkdir -p ~/.codex/skills/gsc-quick-wins
mv ~/Downloads/SKILL.md ~/.codex/skills/gsc-quick-wins/
```

## Good to know

- Each install serves its own MCP server at its own address. Use your install's address.
- Connecting an agent does not connect Google. Search Console, Analytics and any research key need their own setup in SEO Pilot first.
- Behind an Every App gateway, agents connect to the gateway's MCP address instead.

## Read more

- [Install SEO Pilot](/docs/self-hosting)
- [Skills guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SKILLS.md)
