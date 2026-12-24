# Accounts, sign-up and email

With accounts on (`AUTH_MODE=password`), the first visitor creates the administrator's account. After that you choose who else can join.

## Who can create an account

In `deploy/standalone/.env`:

```dotenv
SIGN_UP_MODE=invite
```

- **`invite`** (the default): people join only through an invitation from **Settings → Team**.
- **`open`**: anyone can create an account. Each new account gets a private workspace of its own.

With `open`, what you pay for stays yours. Your AI and your DataForSEO, Context.dev and Google Maps keys work only in the administrator's workspace, which includes everyone you invite to it. Other accounts get the tools that need none of these, and their audits check up to 50 pages.

New accounts are limited to 50 a day, and throwaway email addresses are refused.

People can join an open installation in two ways:

- **With Google**, once you [add "Continue with Google"](GOOGLE_SIGN_IN.md).
- **With an email and password**, once you set up email as below. Without email there is no way to check who owns an address, so this stays off.

## Email for confirmations and forgotten passwords

SEO Pilot sends these emails through [Resend](https://resend.com). Add your domain there and verify it, create an API key that can send, then set both of these:

```dotenv
RESEND_API_KEY=your-resend-key
EMAIL_FROM=SEO Pilot <accounts@example.com>
```

This turns on:

- **Forgot password** on the sign-in page.
- **Email confirmation.** New accounts must open a link before they can sign in. An account made before you set this up is asked to confirm once, the next time it signs in with a password.

SEO Pilot sends at most 80 of these emails a day, and 5 to one address.

Without email, reset a password from the server. Type the new password, press Enter, then Ctrl+D:

```sh
docker compose --project-name seo-pilot --env-file deploy/standalone/.env -f deploy/standalone/compose.yaml exec -T runtime node /opt/standalone/admin.mjs reset-password person@example.com
```

## Behind a Cloudflare Tunnel

Sign-in attempts are limited per visitor address. Behind a tunnel, every visitor looks the same unless you set:

```dotenv
TRUST_CLOUDFLARE_IP=true
```

Set it only when all visitors come through the tunnel. Otherwise anyone could send a false address.

## Apply the settings

Run your usual `docker compose ... up -d` command again, then restart the web container so it reads the new address setting:

```sh
docker compose --project-name seo-pilot --env-file deploy/standalone/.env -f deploy/standalone/compose.yaml restart web
```
