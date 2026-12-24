import { createFileRoute } from "@tanstack/react-router";
import { listBuiltInSkills } from "@/server/features/sam/samSkills";
import { isSignedIn } from "@/server/lib/publicSession";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import {
  SkillPage,
  skillTitle,
} from "@/client/features/public-site/skills/SkillDocs";
import { renderSkillDocument } from "@/client/features/public-site/skills/renderSkillDocument";

const MAX_DESCRIPTION = 155;

// Skill descriptions also tell agents when to run them ("Use when…"). Search
// results only need the first sentence, cut at a word when it is still long.
function searchDescription(description: string) {
  const sentence = description.split(/(?<=\.)\s/)[0];
  if (sentence.length <= MAX_DESCRIPTION) return sentence;
  const cut = sentence.slice(0, MAX_DESCRIPTION);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,\s]+$/, "")}…`;
}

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
        const description = searchDescription(skill.description);
        return renderSkillDocument({
          title: `${name} skill — SEO Pilot`,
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
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { name: "SEO Pilot", item: `${origin}/welcome` },
                  { name: "Skills", item: `${origin}/docs/skills` },
                  { name, item: canonical },
                ].map((crumb, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  ...crumb,
                })),
              },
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
