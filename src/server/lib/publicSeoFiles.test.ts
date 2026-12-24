import { describe, expect, it } from "vitest";
import { publicPages } from "@/client/features/public-site/pages/publicPages";
import { llmsTxt, robotsTxt, sitemapXml } from "./publicSeoFiles";

const origin = "https://seo.example.com";

describe("public SEO files", () => {
  it("robots.txt allows the public pages, keeps the app out and links the sitemap", () => {
    const robots = robotsTxt(origin);
    expect(robots).toContain("Allow: /welcome");
    expect(robots).toContain("Disallow: /p/");
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
  });

  it("sitemap.xml lists only the public pages on the configured origin", () => {
    const xml = sitemapXml(origin);
    expect(xml).toContain(`<loc>${origin}/welcome</loc>`);
    expect(xml).toContain(`<loc>${origin}/privacy</loc>`);
    expect(xml).not.toContain("/p/");
    expect(xml.match(/<url>/g)).toHaveLength(3 + publicPages.length);
    expect(sitemapXml(origin, ["/docs/skills"])).toContain(
      `<loc>${origin}/docs/skills</loc>`,
    );
  });

  it("sitemap.xml dates every product and docs page", () => {
    const xml = sitemapXml(origin);
    expect(publicPages.length).toBeGreaterThan(0);
    for (const page of publicPages) {
      expect(xml).toContain(
        `<url><loc>${origin}${page.path}</loc><lastmod>${page.updated}</lastmod></url>`,
      );
      expect(page.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("llms.txt describes the project and links home, the pages and the skills", () => {
    const llms = llmsTxt(origin, [
      {
        path: "/docs/skills/seo-audit",
        title: "SEO Audit",
        summary: "Audit a website.",
      },
    ]);
    expect(llms).toMatch(/^# SEO Pilot\n\n> /);
    expect(llms).toContain(`(${origin}/welcome)`);
    for (const page of publicPages) {
      expect(llms).toContain(`(${origin}${page.path})`);
    }
    expect(llms).toContain(
      `- [SEO Audit](${origin}/docs/skills/seo-audit): Audit a website.`,
    );
  });
});
