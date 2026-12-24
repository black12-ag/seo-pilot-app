import { createFileRoute } from "@tanstack/react-router";
import { listBuiltInSkills } from "@/server/features/sam/samSkills";
import { isSignedIn } from "@/server/lib/publicSession";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import {
  SkillIndexPage,
  skillTitle,
} from "@/client/features/public-site/skills/SkillDocs";
import { renderSkillDocument } from "@/client/features/public-site/skills/renderSkillDocument";

export const Route = createFileRoute("/docs/skills/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const canonical = `${getPublicOrigin(request)}/docs/skills`;
        const skills = listBuiltInSkills();
        return renderSkillDocument({
          title: "Free SEO skills for Claude Code and Codex — SEO Pilot",
          description:
            "Free SEO and AI-search workflows for SEO Pilot, Claude Code and Codex: site audits, Search Console quick wins, weekly briefs and more.",
          canonical,
          structuredData: {
            "@type": "CollectionPage",
            name: "SEO Pilot skills",
            url: canonical,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: skills.map((skill, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: skillTitle(skill.name),
                url: `${canonical}/${skill.name}`,
              })),
            },
          },
          body: (
            <SkillIndexPage
              skills={skills}
              signedIn={await isSignedIn(request)}
            />
          ),
        });
      },
    },
  },
});
