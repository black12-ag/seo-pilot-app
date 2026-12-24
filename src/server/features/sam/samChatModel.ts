import { withPgClient } from "@/db";
import { buildSamChatModel, resolveAiRoute } from "@/server/lib/openrouter";

/** SAM's model, on the AI of the workspace it is talking in. */
export function samChatModel(
  env: Cloudflare.Env,
  reasoningEffort: "max" | "low",
  loadContext: () => Promise<{ project: { id: string } } | null>,
) {
  return buildSamChatModel(env, reasoningEffort, () =>
    withPgClient(async () => {
      const context = await loadContext();
      if (!context) return { access: null, message: null };
      return resolveAiRoute(env, { projectId: context.project.id });
    }),
  );
}
