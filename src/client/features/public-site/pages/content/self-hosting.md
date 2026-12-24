## What you need

- A computer or server with Docker and the `docker compose` command (Compose v2).
- Git.
- About 2 GB of free memory, or 4 GB if you also run AI on your own login.

## Install

```sh
curl -fsSL https://raw.githubusercontent.com/black12-ag/seo-pilot-app/main/scripts/install.sh | sh
```

The script downloads SEO Pilot, creates its settings with new random secrets, downloads the ready-made image (amd64 or arm64) and starts it on port 3001. It never overwrites a setting you already filled in.

### Options

Add options after `sh -s --`. For example, `| sh -s -- --with-ai`.

| Option        | What it does                                                                 |
| ------------- | ---------------------------------------------------------------------------- |
| `--url URL`   | Sets the public address, such as `https://seo.example.com`                   |
| `--port PORT` | Sets the local port (default 3001)                                           |
| `--with-ai`   | Also runs the AI engine on your own signed-in `agy`, `claude` or `codex`     |
| `--build`     | Builds the image on this computer instead of downloading the published one   |
| `--update`    | Gets the latest version and restarts                                         |
| `--dir DIR`   | Where to download SEO Pilot (default `./seo-pilot-app`)                      |
| `--dry-run`   | Writes the settings and prints the Docker commands without starting anything |

## Create your account

Open `http://localhost:3001/sign-in`. On a new install it takes you to create the first account, which becomes the administrator. After that, other people join by invitation, unless you [open sign-up](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/ACCOUNTS_AND_EMAIL.md).

Create this account before you make the site public.

## Connect Google

Set up your own free Google login for [Search Console](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SELF_HOSTING_GOOGLE_SEARCH_CONSOLE.md) and [Analytics](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SELF_HOSTING_GOOGLE_ANALYTICS.md), then add your sites. The Google login is your own, and your data goes from Google to your server only.

Audits need no account. [Rank tracking](/features/rank-tracking) and [keyword ideas](/features/keyword-research) start once Search Console is connected.

## Put it on your own domain

SEO Pilot listens only on your own machine (`127.0.0.1`) by default. The simplest way to reach it at an address such as `https://seo.example.com` is a free Cloudflare Tunnel. It needs no open ports and gives you HTTPS. Your domain must use Cloudflare for DNS. You can use your own reverse proxy instead.

Either way, set `BETTER_AUTH_URL` to the public address. Sign-in only works on the address set there. The [domain guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/PUBLISH_ON_YOUR_DOMAIN.md) goes step by step.

## Optional extras

- [Add "Continue with Google"](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/GOOGLE_SIGN_IN.md) to the sign-in page.
- [Run AI on your own `agy`, `claude` or `codex` login](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/AI_ENGINE.md), or on an OpenRouter key.
- Page speed in audits, with a free `PAGESPEED_API_KEY` in `deploy/standalone/.env`.
- [Free backlinks from Common Crawl](/features/backlinks), prepared with one monthly command.
- [Connect an AI agent](/docs/mcp) such as Claude Code or Codex to your install's MCP server.
- [Add a DataForSEO key](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/DATAFORSEO_API_KEY.md) for competitor, backlink and ranking data. It is pay-as-you-go.

## Update

Run the install command again with `--update`, from the folder where you first ran it:

```sh
curl -fsSL https://raw.githubusercontent.com/black12-ag/seo-pilot-app/main/scripts/install.sh | sh -s -- --update
```

From a checkout, run `sh scripts/install.sh --update`.

## Back up

Back up before you update. From the repository folder:

```sh
cd deploy/standalone
COMPOSE_PROJECT_NAME=seo-pilot node ../../scripts/celld/backup.mjs backup /absolute/private/new-backup-directory
cd ../..
```

The destination folder must be new. The backup briefly stops SEO Pilot, archives its storage and settings, records checksums and starts it again. It needs Node.js 22 on the host. The backup contains credentials, so store it privately.

Keep the Docker volumes. They hold your accounts, settings and data, and removing them deletes that state.

## Build from source

Add `--build` to the install command to build the image yourself. The [source guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/SELF_HOSTING_SEO_PILOT.md) has the manual steps and every setting.
