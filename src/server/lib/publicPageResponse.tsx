import { PublicPageView } from "@/client/features/public-site/pages/PublicPageView";
import { publicPages } from "@/client/features/public-site/pages/publicPages";
import { renderSkillDocument } from "@/client/features/public-site/skills/renderSkillDocument";
import { isSignedIn } from "@/server/lib/publicSession";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import { breadcrumbList } from "@/shared/jsonLd";

/** Serves one page from the public page list, or a 404 when the path has none. */
export async function publicPageResponse(request: Request, path: string) {
  const page = publicPages.find((candidate) => candidate.path === path);
  if (!page) return new Response("Page not found", { status: 404 });
  const origin = getPublicOrigin(request);
  const canonical = `${origin}${page.path}`;
  return renderSkillDocument({
    title: page.title,
    description: page.description,
    canonical,
    structuredData: {
      "@graph": [
        {
          "@type": page.section === "Docs" ? "TechArticle" : "WebPage",
          headline: page.h1,
          description: page.description,
          url: canonical,
          dateModified: page.updated,
          isAccessibleForFree: true,
        },
        breadcrumbList([
          { name: "SEO Pilot", item: `${origin}/welcome` },
          { name: page.h1, item: canonical },
        ]),
      ],
    },
    body: <PublicPageView page={page} signedIn={await isSignedIn(request)} />,
  });
}
