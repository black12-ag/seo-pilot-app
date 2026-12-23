import { z } from "zod";

export const ACTIVITY_KINDS = [
  "audit",
  "rank_check",
  "ai_run",
  "map_check",
  "report",
  "publishing",
  "skill",
] as const;

export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const ACTIVITY_PAGE_SIZE = 50;
export const ACTIVITY_MAX_ENTRIES = 300;

export const activityLogInputSchema = z.object({
  projectId: z.string().min(1),
  kind: z.enum(ACTIVITY_KINDS).optional(),
  problemsOnly: z.boolean().default(false),
  limit: z
    .number()
    .int()
    .min(1)
    .max(ACTIVITY_MAX_ENTRIES)
    .default(ACTIVITY_PAGE_SIZE),
});

export type ActivityStatus = "running" | "completed" | "partial" | "failed";

export type ActivityEntry = {
  id: string;
  kind: ActivityKind;
  title: string;
  /** Plain facts about the run, such as "12 of 40 pages". */
  detail: string | null;
  status: ActivityStatus;
  /** A message or an error code; the page words the known codes. */
  error: string | null;
  startedAtMs: number;
  finishedAtMs: number | null;
  /** The record the entry's page opens, when it has a page of its own. */
  targetId: string | null;
};
