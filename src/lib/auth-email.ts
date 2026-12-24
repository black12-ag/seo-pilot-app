import type { BetterAuthOptions } from "better-auth";
import { AuthRepository } from "@/server/auth/repositories/AuthRepository";
import {
  sendHostedPasswordResetEmail,
  sendHostedVerificationEmail,
} from "@/server/email/loops";
import {
  canEmailAccountLinks,
  sendExistingAccountEmail,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "@/server/email/resend";

type AccountEmailOptions = {
  emailAndPassword: Omit<
    NonNullable<BetterAuthOptions["emailAndPassword"]>,
    "enabled"
  >;
  emailVerification?: BetterAuthOptions["emailVerification"];
};

export function hostedAccountEmail(bypass: boolean): AccountEmailOptions {
  return {
    emailAndPassword: {
      requireEmailVerification: !bypass,
      sendResetPassword: ({ user, url }) =>
        sendHostedPasswordResetEmail({ email: user.email, resetUrl: url }),
    },
    emailVerification: bypass
      ? undefined
      : {
          sendOnSignUp: true,
          autoSignInAfterVerification: true,
          sendVerificationEmail: ({ user, url }) =>
            sendHostedVerificationEmail({
              email: user.email,
              confirmationUrl: url,
            }),
        },
  };
}

// Password mode (self-hosted accounts) emails links only once the operator has
// given it a Resend key and a sender. Without them nothing is ever verified by
// email, and the operator's commands (src/server/standalone/admin.ts) reset
// passwords.
export function standaloneAccountEmail(baseUrl: string): AccountEmailOptions {
  // The operator's create-user call must not mint a session for anyone.
  if (!canEmailAccountLinks())
    return {
      emailAndPassword: { autoSignIn: false, requireEmailVerification: false },
    };
  return {
    emailAndPassword: {
      autoSignIn: false,
      requireEmailVerification: true,
      sendResetPassword: ({ user, url }) =>
        sendPasswordResetEmail(user.email, url),
      // The reset link went to this address, so using it confirms the address.
      onPasswordReset: ({ user }) => AuthRepository.confirmEmail(user.id),
      onExistingUserSignUp: ({ user }) =>
        sendExistingAccountEmail(
          user.email,
          new URL("/forgot-password", baseUrl).toString(),
        ),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        // Accounts the operator creates start out confirmed.
        if (!user.emailVerified) await sendVerificationEmail(user.email, url);
      },
    },
  };
}
