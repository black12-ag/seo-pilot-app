import { z } from "zod";
import { domainField } from "@/types/schemas/domain";

export const freeKeywordGapInputSchema = z.object({
  projectId: z.string().min(1),
  competitors: z.array(domainField).min(1).max(3),
});

export const freeDomainOverviewInputSchema = z.object({
  projectId: z.string().min(1),
  domain: domainField,
});

/** What one read of a site's public pages found. Kept in the cache. */
export const siteSnapshotSchema = z.object({
  domain: z.string(),
  readAt: z.string(),
  sitemap: z.enum(["found", "absent", "unknown"]),
  /** Pages the sitemap lists, up to `sitemapLimit`. */
  sitemapPages: z.number(),
  sitemapLimit: z.number(),
  /** The site's largest folders by sitemap pages, such as /blog. */
  sections: z.array(z.object({ path: z.string(), pages: z.number() })),
  pages: z.array(
    z.object({
      url: z.string(),
      title: z.string(),
      description: z.string(),
      /** H1 and H2 text, in page order. */
      headings: z.array(z.string()),
    }),
  ),
  /** Why there are no pages. Null when some were read. */
  problem: z.enum(["unreachable", "robots"]).nullable(),
});

export type SiteSnapshot = z.infer<typeof siteSnapshotSchema>;
