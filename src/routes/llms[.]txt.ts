import { createFileRoute } from "@tanstack/react-router";
import { skillTitle } from "@/client/features/public-site/skills/SkillDocs";
import { skillSummary } from "@/client/features/public-site/skills/skillSummaries";
import { listBuiltInSkills } from "@/server/features/sam/samSkills";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import { llmsTxt } from "@/server/lib/publicSeoFiles";

const skillLinks = () =>
  listBuiltInSkills().map((skill) => ({
    path: `/docs/skills/${skill.name}`,
    title: skillTitle(skill.name),
    summary: skillSummary(skill),
  }));

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(llmsTxt(getPublicOrigin(request), skillLinks()), {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
