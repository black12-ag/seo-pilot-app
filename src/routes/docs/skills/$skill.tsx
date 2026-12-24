import { createFileRoute } from "@tanstack/react-router";
import { listBuiltInSkills } from "@/server/features/sam/samSkills";
import { isSignedIn } from "@/server/lib/publicSession";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import {
  SkillPage,
  skillTitle,
} from "@/client/features/public-site/skills/SkillDocs";
import { renderSkillDocument } from "@/client/features/public-site/skills/renderSkillDocument";
import { skillSearchDescription } from "@/client/features/public-site/skills/skillSummaries";
import { breadcrumbList } from "@/shared/jsonLd";

export const Route = createFileRoute("/docs/skills/$skill")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const skill = listBuiltInSkills().find((s) => s.name === params.skill);
        if (!skill) return new Response("Skill not found", { status: 404 });
        // ?format=md downloads the SKILL.md for Claude Code, Codex or `npx skills add`.
        if (new URL(request.url).searchParams.get("format") === "md") {
          return new Response(skill.raw, {
            headers: {
              "Content-Type": "text/markdown; charset=utf-8",
              "Content-Disposition": `attachment; filename="SKILL.md"`,
            },
          });
        }
        const origin = getPublicOrigin(request);
        const canonical = `${origin}/docs/skills/${skill.name}`;
        const name = skillTitle(skill.name);
        const description = skillSearchDescription(skill);
        return renderSkillDocument({
          title: `${name}: free Claude Code & Codex SEO skill`,
          description,
          canonical,
          structuredData: {
            "@graph": [
              {
                "@type": "TechArticle",
                headline: `${name} skill`,
                description,
                url: canonical,
                isAccessibleForFree: true,
              },
              breadcrumbList([
                { name: "SEO Pilot", item: `${origin}/welcome` },
                { name: "Skills", item: `${origin}/docs/skills` },
                { name, item: canonical },
              ]),
            ],
          },
          body: (
            <SkillPage skill={skill} signedIn={await isSignedIn(request)} />
          ),
        });
      },
    },
  },
});
