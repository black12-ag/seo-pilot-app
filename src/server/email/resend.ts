import { env } from "cloudflare:workers";
import { getAuthMode } from "@/lib/auth-mode";
import { getEnvValueSync } from "@/server/lib/runtime-env";
import { escapeHtml } from "@/shared/escape-html";

const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const DAY_MS = 86_400_000;
// A free Resend account sends 100 emails a day. Staying under that, and
// writing to one address only a few times, keeps a stranger who types in
// other people's addresses from using it up.
const MAX_EMAILS_PER_DAY = 80;
const MAX_EMAILS_PER_ADDRESS = 5;

function getResendConfig() {
  if (getAuthMode(env.AUTH_MODE) !== "password") return null;
  const apiKey = getEnvValueSync(env, "RESEND_API_KEY")?.trim();
  const from = getEnvValueSync(env, "EMAIL_FROM")?.trim();
  return apiKey && from ? { apiKey, from } : null;
}

/** Whether a self-hosted installation can email its account links. */
export function canEmailAccountLinks(): boolean {
  return getResendConfig() !== null;
}

// In memory is enough: the standalone runtime keeps the app alive between
// requests, and a restart only starts the day's count again.
let sent: { address: string; atMs: number }[] = [];

function reserveEmail(address: string) {
  const now = Date.now();
  sent = sent.filter(({ atMs }) => atMs > now - DAY_MS);
  if (
    sent.length >= MAX_EMAILS_PER_DAY ||
    sent.filter((email) => email.address === address).length >=
      MAX_EMAILS_PER_ADDRESS
  )
    throw new Error("Daily limit for account emails reached");
  sent.push({ address, atMs: now });
}

async function sendAccountEmail(input: {
  to: string;
  subject: string;
  text: string;
  button: string;
  url: string;
}) {
  const config = getResendConfig();
  if (!config) throw new Error("Account email is not configured");
  reserveEmail(input.to.trim().toLowerCase());
  const ignore = "If you didn't ask for this, you can ignore this email.";
  const response = await fetch(RESEND_EMAILS_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [input.to],
      subject: input.subject,
      text: `${input.text}\n\n${input.url}\n\n${ignore}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1c1b19"><p>${escapeHtml(input.text)}</p><p><a href="${escapeHtml(input.url)}" style="display:inline-block;padding:10px 18px;border-radius:6px;background:#1c1b19;color:#ffffff;text-decoration:none">${escapeHtml(input.button)}</a></p><p style="font-size:14px;color:#6b6861">${ignore}</p></div>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  // Neither the address nor Resend's reply, which can repeat it, is logged.
  if (!response.ok)
    throw new Error(`Resend refused an account email (${response.status})`);
}

export function sendVerificationEmail(to: string, url: string) {
  return sendAccountEmail({
    to,
    url,
    subject: "Confirm your email for SEO Pilot",
    text: "Confirm this email address to finish creating your SEO Pilot account. The link works for one hour.",
    button: "Confirm email",
  });
}

export function sendPasswordResetEmail(to: string, url: string) {
  return sendAccountEmail({
    to,
    url,
    subject: "Reset your SEO Pilot password",
    text: "Use this link to choose a new SEO Pilot password. It works for one hour.",
    button: "Choose a new password",
  });
}

/** Someone tried to create an account with an address that already has one. */
export function sendExistingAccountEmail(to: string, url: string) {
  return sendAccountEmail({
    to,
    url,
    subject: "You already have an SEO Pilot account",
    text: "Someone tried to create an SEO Pilot account with this email address, but it already has one. If that was you, sign in, or choose a new password if you don't know it.",
    button: "Choose a new password",
  });
}
