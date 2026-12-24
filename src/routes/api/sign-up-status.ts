import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { getFirebaseConfig } from "@/server/auth/firebase-token";
import { isSignUpOpen } from "@/server/auth/owner-services";
import { canEmailAccountLinks } from "@/server/email/resend";
import { getAuthMode } from "@/lib/auth-mode";

// Unauthenticated: tells the sign-in and sign-up pages how this standalone
// installation takes new accounts, and whether it still has none, so its first
// visitor can create the administrator's. Every other mode answers false
// without a database read.
async function handleSignUpStatusRequest(): Promise<Response> {
  let firstAccount = false;
  if (getAuthMode(env.AUTH_MODE) === "password") {
    const { isFirstAccountOpen } = await import("@/server/standalone/sign-up");
    firstAccount = await isFirstAccountOpen();
  }
  return Response.json(
    {
      firstAccount,
      googleSignIn: getFirebaseConfig() !== null,
      signUpOpen: isSignUpOpen(env),
      accountEmail: canEmailAccountLinks(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export const Route = createFileRoute("/api/sign-up-status")({
  server: {
    handlers: {
      GET: () => handleSignUpStatusRequest(),
    },
  },
});
