import { getAuthMode } from "@/lib/auth-mode";
import { getEnvValueSync, getWorkersEnv } from "@/server/lib/runtime-env";

/**
 * Whether anyone may create an account on this self-hosted installation
 * (SIGN_UP_MODE=open). Otherwise people join by invitation.
 */
export function isSignUpOpen(env: object): boolean {
  return (
    getAuthMode(getEnvValueSync(env, "AUTH_MODE")) === "password" &&
    getEnvValueSync(env, "SIGN_UP_MODE") === "open"
  );
}

export type Workspace = { organizationId: string } | { projectId: string };

/** Shown where a feature runs on something only the owner pays for. */
export const OWNER_SERVICES_MESSAGE =
  "AI and paid data aren't included with accounts on this site.";

/**
 * Whether a workspace may use what the installation's owner pays for: their AI
 * and their DataForSEO and Context.dev keys. With open sign-up that is only
 * the administrator's own workspace, which includes everyone invited to it.
 */
export async function usesOwnerServices(
  workspace: Workspace,
): Promise<boolean> {
  if (!isSignUpOpen((await getWorkersEnv()) ?? {})) return true;
  // Loaded on use: callers without open sign-up need no database here.
  const { AuthRepository } =
    await import("@/server/auth/repositories/AuthRepository");
  return AuthRepository.isAdministratorWorkspace(workspace);
}
