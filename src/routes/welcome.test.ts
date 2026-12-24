import { describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({
  env: { AUTH_MODE: "password", BETTER_AUTH_URL: "https://seo.example.com" },
}));
import { load } from "cheerio";
import { Route as SitemapRoute } from "./sitemap[.]xml";
import { Route } from "./welcome";
import {
  INSTALL_COMMAND,
  REPO_URL,
} from "@/client/features/public-site/landing/LandingPage";

describe("public welcome document", () => {
  it("serves semantic content and honest metadata without a session or JavaScript", async () => {
    const handlers = Route.options.server?.handlers;
    if (typeof handlers !== "object" || typeof handlers.GET !== "function") {
      throw new Error("Welcome must expose a GET server handler");
    }
    const response = await handlers.GET({
      request: new Request("http://localhost/welcome"),
      context: undefined,
      params: {},
      pathname: "/welcome",
      next: () => {
        throw new Error("Public document must not delegate");
      },
    });
    if (!(response instanceof Response))
      throw new Error("Expected a document response");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/html; charset=utf-8",
    );
    expect(response.headers.get("content-security-policy")).toContain(
      "default-src 'none'",
    );
    const html = await response.text();
    expect(html).toMatch(/^<!doctype html>/);
    const $ = load(html);
    expect($("html").attr("lang")).toBe("en");
    expect($("title").text()).toContain("SEO Pilot");
    expect($("title").text().length).toBeLessThanOrEqual(60);
    expect($("meta[name=description]").attr("content")).toContain(
      "Search Console",
    );
    expect(
      $("meta[name=description]").attr("content")?.length,
    ).toBeLessThanOrEqual(155);
    expect($("h1, h2").first().is("h1")).toBe(true);
    expect($("meta[name=viewport]").attr("content")).toContain(
      "width=device-width",
    );
    expect($("h1")).toHaveLength(1);
    expect($("h1").attr("aria-label")).toBe("SEO Pilot");
    expect($("link[rel=canonical]").attr("href")).toMatch(/\/welcome$/);
    expect($("meta[property='og:image']").attr("content")).toMatch(
      /\/og-image\.png$/,
    );
    // The questions search engines are told about are the ones on the page.
    const questions = $("#faq li")
      .toArray()
      .map((item) => ({
        "@type": "Question",
        name: $(item).find("h3").text(),
        acceptedAnswer: { "@type": "Answer", text: $(item).find("p").text() },
      }));
    expect(questions).toHaveLength(8);
    const jsonLd: unknown = JSON.parse(
      $("script[type='application/ld+json']").text(),
    );
    expect(jsonLd).toMatchObject({
      "@graph": [
        {
          "@type": "SoftwareApplication",
          isAccessibleForFree: true,
          sameAs: [REPO_URL],
        },
        { "@type": "WebSite", name: "SEO Pilot" },
        { "@type": "FAQPage", mainEntity: questions },
      ],
    });
    expect($("main").text()).toContain("Works with no paid data key");
    expect($("main").text()).toContain("Never a made-up number");
    expect($("main").text()).toContain(INSTALL_COMMAND);
    expect($("main").text()).toContain("example data, not a real site");
    expect($("iframe, form")).toHaveLength(0);
    // Only the page's own script files, never inline code or other hosts.
    $("script:not([type='application/ld+json'])").each((_, script) => {
      expect($(script).attr("src")).toMatch(/^\/landing(-init)?\.js$/);
      expect($(script).text()).toBe("");
    });
    expect(response.headers.get("content-security-policy")).toContain(
      "script-src 'self'",
    );
  });

  it("uses working public destinations and local anchors without prototype records", async () => {
    const handlers = Route.options.server?.handlers;
    if (typeof handlers !== "object" || typeof handlers.GET !== "function") {
      throw new Error("Welcome must expose a GET server handler");
    }
    const response = await handlers.GET({
      request: new Request("http://localhost/welcome"),
      context: undefined,
      params: {},
      pathname: "/welcome",
      next: () => {
        throw new Error("Public document must not delegate");
      },
    });
    if (!(response instanceof Response))
      throw new Error("Expected a document response");
    const html = await response.text();
    const $ = load(html);
    const sitemapHandlers = SitemapRoute.options.server?.handlers;
    if (
      typeof sitemapHandlers !== "object" ||
      typeof sitemapHandlers.GET !== "function"
    ) {
      throw new Error("The sitemap must expose a GET server handler");
    }
    const sitemap = await sitemapHandlers.GET({
      request: new Request("http://localhost/sitemap.xml"),
      context: undefined,
      params: {},
      pathname: "/sitemap.xml",
      next: () => {
        throw new Error("The sitemap must not delegate");
      },
    });
    if (!(sitemap instanceof Response)) throw new Error("Expected a sitemap");
    const listed = Array.from(
      (await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
      (match) => new URL(match[1]).pathname,
    );
    // "/" sends signed-out visitors back here, so sign-in must go to /sign-in.
    expect(
      $("a").filter((_, link) => $(link).attr("href") === "/").length,
    ).toBe(0);
    expect($("a[href='/sign-in']").length).toBeGreaterThan(0);
    expect($(`a[href='${REPO_URL}']`).length).toBeGreaterThan(0);
    $("a").each((_, link) => {
      const href = $(link).attr("href");
      if (href?.startsWith(REPO_URL)) return;
      expect(href).toMatch(/^[/#]/);
      if (href?.startsWith("#")) expect($(href)).toHaveLength(1);
      // Every page it links to is a public page listed in the sitemap.
      else if (href !== "/sign-in") expect(listed, href).toContain(href);
    });
    expect(html).not.toMatch(
      /figma\.com|mobbin\.com|ethio-viral\.com|2,841|12\.4%/,
    );
  });
});
