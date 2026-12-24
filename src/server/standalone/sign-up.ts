import { env } from "cloudflare:workers";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { isDisposableEmailDomain } from "@/server/auth/disposable-email";
import { isSignUpOpen } from "@/server/auth/owner-services";
import { AuthRepository } from "@/server/auth/repositories/AuthRepository";
import { canEmailAccountLinks } from "@/server/email/resend";
import { isOperatorRequest } from "@/server/standalone/operator-auth";

const signUpBodySchema = z.object({ email: z.string() });

const DAY_MS = 86_400_000;
const MAX_OPEN_SIGN_UPS_PER_DAY = 50;

// The standalone Docker edition closes public registration unless the operator
// opens it (SIGN_UP_MODE=open). Two sign-ups are always allowed from the
// browser: the first account on a fresh installation, which becomes the
// administrator, and an address that holds a pending invitation, which joins
// the inviter's organization. The operator command
// (src/server/standalone/admin.ts) can create any account.
export async function isFirstAccountOpen(): Promise<boolean> {
  return !(await AuthRepository.hasAnyUser());
}

export async function isStandaloneSignUpOpen(
  email: string | undefined,
): Promise<boolean> {
  if (await isFirstAccountOpen()) return true;
  if (!email) return false;
  return AuthRepository.hasPendingInvitationForEmail(email);
}

/** Whether a stranger may create an account with an email and password. */
export function isPasswordSignUpOpen(): boolean {
  // Without email, nobody could tell whose address it is.
  return isSignUpOpen(env) && canEmailAccountLinks();
}

/** The limits on accounts anyone may create. */
export async function assertOpenSignUpAllowed(email: string): Promise<void> {
  if (isDisposableEmailDomain(email))
    throw new APIError("BAD_REQUEST", {
      message: "Please sign up with a non-disposable email address.",
    });
  const today = await AuthRepository.countUsersCreatedSince(
    new Date(Date.now() - DAY_MS),
  );
  if (today >= MAX_OPEN_SIGN_UPS_PER_DAY)
    throw new APIError("TOO_MANY_REQUESTS", {
      message: "Too many new accounts today. Please try again tomorrow.",
    });
}

// The Better Auth sign-up hook. The operator command, which carries the
// operator secret, may always create an account.
export async function assertStandaloneSignUpOpen(
  headers: Headers | undefined,
  body: unknown,
): Promise<void> {
  if (isOperatorRequest(headers)) return;
  const parsed = signUpBodySchema.safeParse(body);
  const email = parsed.success ? parsed.data.email : undefined;
  if (await isStandaloneSignUpOpen(email)) return;
  if (email && isPasswordSignUpOpen()) return assertOpenSignUpAllowed(email);
  throw new APIError("FORBIDDEN", {
    message: "Registration is closed. Ask an administrator for an invitation.",
  });
}

// Operator bypass applies only to its password signup route, never OAuth.
// Returns whether the address needs no confirmation: the operator vouches for
// the accounts it creates, and for the first one, which is their own.
export async function assertStandaloneUserCreation(
  user: { email: string },
  ctx: { path?: string; headers?: Headers } | null | undefined,
): Promise<boolean> {
  const headers = ctx?.path === "/sign-up/email" ? ctx.headers : undefined;
  await assertStandaloneSignUpOpen(headers, user);
  return isOperatorRequest(headers) || (await isFirstAccountOpen());
}
