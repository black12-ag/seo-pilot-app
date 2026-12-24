import { createFileRoute } from "@tanstack/react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { LandingPage } from "@/client/features/public-site/landing/LandingPage";
import { faq } from "@/client/features/public-site/landing/landingContent";
import landingCss from "@/client/features/public-site/landing/landing.css?raw";
import { REPO_URL } from "@/client/features/public-site/landing/landingLinks";
import { isSignedIn } from "@/server/lib/publicSession";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import { jsonLd } from "@/shared/jsonLd";
import { PUBLIC_PAGE_CACHE_HEADERS } from "@/shared/public-page-headers";

const TITLE = "SEO Pilot — Free, open-source, self-hosted SEO tool";
const DESCRIPTION =
  "Free, open-source SEO tool you host yourself: site audits, Search Console rank tracking, backlinks, AI visibility and an MCP server. One Docker command.";

function structuredData(origin: string) {
  return jsonLd({
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "SEO Pilot",
        url: `${origin}/welcome`,
        image: `${origin}/og-image.png`,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "SEO software",
        operatingSystem: "Linux, macOS, Windows (Docker)",
        softwareRequirements: "Docker, about 2 GB of memory",
        description:
          "Free, open-source, self-hosted SEO tool: site audits, Google rankings and keyword ideas from Search Console, backlinks from Common Crawl, AI visibility and an MCP server.",
        featureList: [
          "Site audit",
          "Rank tracking from Google Search Console",
          "Keyword ideas from Google Search Console",
          "Backlinks from Common Crawl",
          "AI visibility",
          "MCP server",
          "Agent skills",
        ],
        license: "https://opensource.org/licenses/MIT",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        codeRepository: REPO_URL,
        sameAs: [REPO_URL],
      },
      { "@type": "WebSite", name: "SEO Pilot", url: `${origin}/welcome` },
      {
        "@type": "FAQPage",
        mainEntity: faq.map(([question, answer]) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  });
}

// Public static document, like the existing raw report routes: it bypasses
// the private ClientOnly shell without changing any workspace or API gate.
export const Route = createFileRoute("/welcome")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = getPublicOrigin(request);
        const signedIn = await isSignedIn(request);
        return new Response(
          "<!doctype html>" +
            renderToStaticMarkup(
              <html lang="en">
                <head>
                  <meta charSet="utf-8" />
                  <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1"
                  />
                  <title>{TITLE}</title>
                  <meta name="description" content={DESCRIPTION} />
                  <meta name="theme-color" content="#f3f1ea" />
                  <meta property="og:title" content={TITLE} />
                  <meta property="og:description" content={DESCRIPTION} />
                  <meta property="og:type" content="website" />
                  <meta property="og:url" content={`${origin}/welcome`} />
                  <meta
                    property="og:image"
                    content={`${origin}/og-image.png`}
                  />
                  <meta property="og:image:width" content="1200" />
                  <meta property="og:image:height" content="630" />
                  <meta name="twitter:card" content="summary_large_image" />
                  <link rel="canonical" href={`${origin}/welcome`} />
                  <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: structuredData(origin) }}
                  />
                  <link
                    rel="icon"
                    type="image/svg+xml"
                    href="/seo-pilot-mark.svg"
                  />
                  <link
                    rel="preload"
                    href="/fonts/anton-400.woff2"
                    as="font"
                    type="font/woff2"
                    crossOrigin=""
                  />
                  <link
                    rel="preload"
                    href="/fonts/onest-variable.woff2"
                    as="font"
                    type="font/woff2"
                    crossOrigin=""
                  />
                  <style>{landingCss}</style>
                  <script src="/landing-init.js" />
                </head>
                <body className="public-landing">
                  <LandingPage signedIn={signedIn} />
                  <script type="module" src="/landing.js" />
                </body>
              </html>,
            ),
          {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              ...PUBLIC_PAGE_CACHE_HEADERS,
              "Content-Security-Policy":
                "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
              "X-Content-Type-Options": "nosniff",
              "Referrer-Policy": "strict-origin-when-cross-origin",
            },
          },
        );
      },
    },
  },
});
