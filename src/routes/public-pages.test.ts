import { describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({
  env: { AUTH_MODE: "password", BETTER_AUTH_URL: "https://seo.example.com" },
}));
import { load } from "cheerio";
import { Route as AlternativeRoute } from "./alternatives/$tool";
import { Route as McpRoute } from "./docs/mcp";
import { Route as SelfHostingRoute } from "./docs/self-hosting";
import { Route as SkillRoute } from "./docs/skills/$skill";
import { Route as SkillsRoute } from "./docs/skills/index";
import { Route as FeatureRoute } from "./features/$feature";
import { Route as LlmsRoute } from "./llms[.]txt";
import { Route as OpenSourceRoute } from "./open-source-seo-tool";
import { Route as PricingRoute } from "./pricing";
import { Route as PrivacyRoute } from "./privacy";
import { Route as RobotsRoute } from "./robots[.]txt";
import { Route as SitemapRoute } from "./sitemap[.]xml";
import { Route as TermsRoute } from "./terms";
import { Route as WelcomeRoute } from "./welcome";

const ORIGIN = "https://seo.example.com";

type Params = Record<string, string>;
type Page = {
  options: {
    server: {
      handlers: {
        GET: (input: {
          request: Request;
          params: Params;
        }) => Response | Promise<Response>;
      };
    };
  };
};

const staticRoutes: Record<string, unknown> = {
  "/welcome": WelcomeRoute,
  "/privacy": PrivacyRoute,
  "/terms": TermsRoute,
  "/pricing": PricingRoute,
  "/open-source-seo-tool": OpenSourceRoute,
  "/docs/mcp": McpRoute,
  "/docs/self-hosting": SelfHostingRoute,
  "/docs/skills": SkillsRoute,
  "/sitemap.xml": SitemapRoute,
  "/robots.txt": RobotsRoute,
  "/llms.txt": LlmsRoute,
};

// The file routes a signed-out visitor can reach, matched the way the router does.
function match(path: string): [unknown, Params] {
  if (staticRoutes[path]) return [staticRoutes[path], {}];
  const [, section, ...rest] = path.split("/");
  const name = rest.join("/");
  if (section === "features") return [FeatureRoute, { feature: name }];
  if (section === "alternatives") return [AlternativeRoute, { tool: name }];
  if (path.startsWith("/docs/skills/")) {
    return [SkillRoute, { skill: path.slice("/docs/skills/".length) }];
  }
  throw new Error(`No public route for ${path}`);
}

async function open(path: string) {
  const [route, params] = match(path);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the page's GET handler is read
  const { handlers } = (route as Page).options.server;
  return handlers.GET({ request: new Request(`${ORIGIN}${path}`), params });
}

async function sitemapPaths() {
  const xml = await (await open("/sitemap.xml")).text();
  return Array.from(
    xml.matchAll(/<loc>([^<]+)<\/loc>/g),
    (found) => new URL(found[1]).pathname,
  );
}

const newPages = [
  "/pricing",
  "/open-source-seo-tool",
  "/features/rank-tracking",
  "/features/site-audit",
  "/features/ai-visibility",
  "/features/backlinks",
  "/features/keyword-research",
  "/docs/mcp",
  "/docs/self-hosting",
  "/alternatives/ahrefs",
  "/alternatives/semrush",
];

describe("public product and docs pages", () => {
  it("lists every new page in the sitemap with the day it last changed", async () => {
    const xml = await (await open("/sitemap.xml")).text();
    for (const path of newPages) {
      expect(xml, path).toMatch(
        new RegExp(
          `<loc>${ORIGIN}${path}</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod>`,
        ),
      );
    }
  });

  it("serves each sitemap page signed out with search-length metadata and one h1", async () => {
    const titles = new Set<string>();
    for (const path of await sitemapPaths()) {
      const response = await open(path);
      expect(response.status, path).toBe(200);
      const $ = load(await response.text());
      const title = $("title").text();
      expect(title.length, path).toBeGreaterThan(10);
      expect(title.length, path).toBeLessThanOrEqual(60);
      expect(titles.has(title), `${path} repeats a title`).toBe(false);
      titles.add(title);
      const description = $("meta[name=description]").attr("content") ?? "";
      expect(description.length, path).toBeGreaterThan(50);
      expect(description.length, path).toBeLessThanOrEqual(155);
      expect($("h1"), path).toHaveLength(1);
      expect($("link[rel=canonical]").attr("href"), path).toBe(
        `${ORIGIN}${path}`,
      );
    }
  });

  it("keeps every sitemap page open to search engines", async () => {
    const robots = await (await open("/robots.txt")).text();
    const disallowed = Array.from(
      robots.matchAll(/^Disallow: (.+)$/gm),
      (found) => found[1],
    );
    expect(disallowed.length).toBeGreaterThan(0);
    for (const path of await sitemapPaths()) {
      const response = await open(path);
      const $ = load(await response.text());
      expect($("meta[name=robots]"), path).toHaveLength(0);
      expect(response.headers.get("x-robots-tag"), path).toBeNull();
      expect(
        disallowed.filter((prefix) => path.startsWith(prefix)),
        path,
      ).toEqual([]);
    }
  });

  it("links only to pages that exist, on each page and in llms.txt", async () => {
    const listed = await sitemapPaths();
    const linked = new Set<string>();
    for (const path of listed) {
      const $ = load(await (await open(path)).text());
      $("a[href^='/']").each((_, link) => {
        linked.add(($(link).attr("href") ?? "").split(/[?#]/)[0]);
      });
    }
    const llms = await (await open("/llms.txt")).text();
    for (const [, url] of llms.matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
      if (url.startsWith(ORIGIN)) linked.add(new URL(url).pathname);
    }
    // "/" is the signed-in way into the app, and sign-in is not indexed.
    linked.delete("/sign-in");
    for (const path of newPages) expect(linked, path).toContain(path);
    for (const path of linked) expect(listed, path).toContain(path);
  });

  it("answers 404 for a feature or comparison that has no page", async () => {
    expect((await open("/features/nope")).status).toBe(404);
    expect((await open("/alternatives/nope")).status).toBe(404);
    // A feature's name is not a page of another kind.
    expect((await open("/alternatives/rank-tracking")).status).toBe(404);
  });
});
