# Self-host SEO Pilot from source

This guide builds SEO Pilot from source. Most people don't need it: the
[one-command install](../README.md#use-it-yourself) downloads the published
image (`ghcr.io/black12-ag/seo-pilot-app`, for amd64 and arm64) and starts it.
Build from source when you want to change the code or check the build yourself.

## Start locally

Install Docker Engine with Compose or Docker Desktop. Clone the repository:

```sh
git clone https://github.com/black12-ag/seo-pilot-app.git
cd seo-pilot-app
cp deploy/standalone/.env.example deploy/standalone/.env
```

Edit `deploy/standalone/.env`. Choose your own storage secret, and add the local
image name so the source build has its own tag:

```dotenv
STORAGE_ACCESS_KEY=seo-pilot
STORAGE_SECRET_KEY=replace-with-your-own-long-random-secret
SEO_PILOT_IMAGE=seo-pilot-platform:local
AUTH_MODE=password
BETTER_AUTH_URL=http://localhost:3001
PORT=3001
```

You can generate a storage secret locally with `openssl rand -hex 32`. Keep the
environment file private and out of Git. If you choose another port, update both
`PORT` and `BETTER_AUTH_URL`.

Build and start the isolated installation:

```sh
docker compose --project-name seo-pilot --env-file deploy/standalone/.env -f deploy/standalone/compose.yaml -f deploy/standalone/compose.build.yaml up -d --build
```

Open `http://localhost:3001/welcome`, then **Open workspace**. The first visitor
creates the administrator account; later teammates join through invitations,
unless you [open sign-up](./ACCOUNTS_AND_EMAIL.md).
Create that account before exposing the installation publicly. The Compose port
binds to loopback by default. Public hosting requires HTTPS and the matching
`BETTER_AUTH_URL`.

The initial build downloads dependencies and the pinned runtime. Later builds
reuse Docker's cache. It installs Debian packages over verified HTTPS and checks
the runtime binary's checksum.

## Providers and verification

The app starts and works with no provider keys. Audits, Search Console, Analytics
and website research on your own AI login are free. Configure your own providers
to add their data, models or rendering; their usage and your hosting have
separate costs.

DataForSEO is optional. It adds competitor, backlink and ranking data. Without it
those pages stay in the menu marked **Optional**, show no numbers and charge
nothing. See [DataForSEO API key](./DATAFORSEO_API_KEY.md). Backlinks is the
exception: with no key it shows free domain-level data from Common Crawl once
you run [one command](./FREE_BACKLINKS.md). Rank Tracking and Keyword Research
also work with no key, from your own Search Console. See
[free rankings](./FREE_RANKINGS.md).

Page speed in audits uses DataForSEO when it has a key, and Google PageSpeed
Insights otherwise. Google refused calls without a key when we tried them, so
create your own free key in the Google Cloud console, enable the PageSpeed
Insights API for its project, and set `PAGESPEED_API_KEY`. Google sets the limits
and shows them in the console. Each page checked sends its address to Google, and
a lab run can't measure interaction time, so that value stays empty. If the check
is refused, the rest of the audit still runs.

Site verification is in **Settings → Integrations → Site authority**. Use the
[site authority guide](./site-authority.md) for an
exact HTTPS origin and its file or DNS instructions. Verification does not
connect a CMS or publish a change. The complete content/publishing automation
flow remains in development.

The [recurring audit guide](./recurring-audits.md)
describes opt-in plain HTTP schedules, the finite installation policy, daily
allowances and evidence. Keep the policy unset until the installation and
schedules have been reviewed. Paid recurring rendering/Lighthouse and the
remaining complete-platform modules are still in development.

The [manual content studio guide](./content-studio.md)
describes briefs, attributed sources, bounded public URL capture, Markdown
revisions, human review and exports. Capture works without model or data provider
keys when the protected transport is configured and available. Paid generation,
paid rendering checks and publishing remain in development.

AI features can run on an OpenRouter key or on your own logged-in `agy`, `claude`
or `codex` on this server. See [Choose how AI runs](AI_ENGINE.md).

## Stop and restart

```sh
docker compose --project-name seo-pilot --env-file deploy/standalone/.env -f deploy/standalone/compose.yaml stop
docker compose --project-name seo-pilot --env-file deploy/standalone/.env -f deploy/standalone/compose.yaml up -d
```

Keep the named volumes: they hold accounts, configuration and application data.
Removing volumes deletes that state.

## Back up before updating

From the repository root, use the existing backup utility with the same project:

```sh
cd deploy/standalone
COMPOSE_PROJECT_NAME=seo-pilot node ../../scripts/celld/backup.mjs backup /absolute/private/new-backup-directory
cd ../..
```

The destination must be new. The utility briefly stops this installation,
archives storage/configuration, records checksums, and restarts its previously
running services. The backup contains credentials; store it privately.
The host needs Node.js 22 to run this backup utility.

After backing up, update the source and rerun the source-build command above:

```sh
git pull --ff-only origin main
```

Preserve your environment file, image tag, project name and volumes. An older
`.env` that sets `OPENSEO_IMAGE` keeps working; new installs use `SEO_PILOT_IMAGE`.
