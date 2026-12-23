import { env } from "cloudflare:workers";
import { getAuth, hasBetterAuthConfig } from "@/lib/auth";
import { usesBetterAuth } from "@/lib/auth-mode";
import { hasSessionCookie } from "@/server/lib/publicHome";

/**
 * Whether a public page's menu offers "Open app" instead of "Sign in". Only
 * the menu depends on it: the app checks access itself. Without the app's own
 * accounts there is no sign-in page, so the app is always the way in.
 */
export async function isSignedIn(request: Request): Promise<boolean> {
  if (!usesBetterAuth(env.AUTH_MODE)) return true;
  if (!hasSessionCookie(request) || !hasBetterAuthConfig()) return false;
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    return Boolean(session?.user);
  } catch (error) {
    // A public page still opens when the session can't be read.
    console.error("[public-session] could not read the session:", error);
    return false;
  }
}
