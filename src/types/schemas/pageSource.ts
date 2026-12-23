import { z } from "zod";

export const pageSourceInputSchema = z.object({
  projectId: z.string().min(1),
  url: z.string().trim().min(1).max(2_048),
});

export type PageMarkKind =
  | "title"
  | "description"
  | "canonical"
  | "robots"
  | "heading"
  | "link"
  | "schema";

/** One SEO element, and where it sits in the source as string offsets. */
export type PageMark = {
  kind: PageMarkKind;
  start: number;
  end: number;
  /** The title, heading or anchor text, the meta content, or the schema types. */
  label: string;
  /** "H2" for a heading, "External, nofollow" for a link. */
  tag: string | null;
  /** The address a link or canonical points at. */
  url: string | null;
};

export type PageSource = {
  status: "ok";
  url: string;
  /** The addresses that redirected here, in order. */
  redirects: string[];
  httpStatus: number;
  responseTimeMs: number;
  robotsHeader: string | null;
  html: string;
  /** The page was longer than we read. */
  truncated: boolean;
  wordCount: number;
  /** An app shell that only fills in once JavaScript runs. */
  javascriptShell: boolean;
  marks: PageMark[];
  /** More elements exist than are marked. */
  marksTruncated: boolean;
};

export type PageSourceResult =
  | PageSource
  | {
      status: "failed";
      reason: "unreachable" | "too_many_redirects" | "not_html";
      url: string;
    };
