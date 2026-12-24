import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { isHostedClientAuthMode, usesBetterAuthClient } from "@/lib/auth-mode";

const signUpStatusSchema = z.object({
  firstAccount: z.boolean(),
  googleSignIn: z.boolean(),
  /** Anyone may create an account, not only someone invited. */
  signUpOpen: z.boolean(),
  /** Account links (confirm email, reset password) can be emailed. */
  accountEmail: z.boolean(),
});

// How this standalone installation takes new accounts
// (src/routes/api/sign-up-status.ts).
export const signUpStatusQueryOptions = () =>
  queryOptions({
    queryKey: ["sign-up-status"],
    queryFn: async () => {
      const response = await fetch("/api/sign-up-status");
      if (!response.ok) throw new Error(`sign-up status: ${response.status}`);
      return signUpStatusSchema.parse(await response.json());
    },
    // Fresh on every mount (the answer flips once the account exists), but
    // not behind the user's back while a form is on screen.
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

/**
 * Whether the pages behind emailed account links work here: always on the
 * hosted service, and on a self-hosted one once it can send email. Undefined
 * while that is unknown.
 */
export function useAccountEmail(): boolean | undefined {
  const isHostedMode = isHostedClientAuthMode();
  const asks = !isHostedMode && usesBetterAuthClient();
  const status = useQuery({ ...signUpStatusQueryOptions(), enabled: asks });
  if (!asks) return isHostedMode;
  return status.isPending ? undefined : status.data?.accountEmail === true;
}
