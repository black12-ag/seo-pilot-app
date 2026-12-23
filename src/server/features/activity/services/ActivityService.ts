import { sortBy } from "remeda";
import { publicAiAnswerError } from "@/server/features/ai-visibility/services/aiVisibilityErrors";
import type {
  ActivityEntry,
  ActivityKind,
  ActivityStatus,
} from "@/types/schemas/activity";
import {
  ActivityRepository as repo,
  type ActivityQuery,
} from "../repositories/ActivityRepository";

/** SQLite's own timestamps are UTC with a space and no zone; the rest are ISO. */
function toMs(timestamp: string): number {
  return Date.parse(
    timestamp.includes("T") ? timestamp : `${timestamp.replace(" ", "T")}Z`,
  );
}

const toMsOrNull = (timestamp: string | null) =>
  timestamp ? toMs(timestamp) : null;

function toStatus(
  status: "pending" | "queued" | "running" | "completed" | "partial" | "failed",
): ActivityStatus {
  return status === "pending" || status === "queued" ? "running" : status;
}

const PUBLISH_STATUS = {
  sending: "running",
  trashing: "running",
  verified: "completed",
  trashed: "completed",
  uncertain: "partial",
  mismatch: "partial",
  trash_uncertain: "partial",
  not_found: "failed",
  failed: "failed",
} as const;

const SKILL_STATUS = {
  running: "running",
  completed: "completed",
  failed: "failed",
  needs_ai: "failed",
} as const;

/** A finished run with an error missed some keywords; an active one may still get them. */
function rankOutcome(
  status: "pending" | "running" | "completed" | "failed",
  error: string | null,
): Pick<ActivityEntry, "status" | "error"> {
  if (status === "failed") return { status, error };
  return status === "completed" && error
    ? { status: "partial", error: "Some keywords had no confirmed result." }
    : { status: toStatus(status), error: null };
}

const AI_TRIGGERS = {
  baseline: "First check",
  scheduled: "Scheduled check",
  manual: "Manual check",
} as const;

type EntryLoader = (query: ActivityQuery) => Promise<ActivityEntry[]>;

const loaders: Record<ActivityKind, EntryLoader> = {
  audit: async (query) =>
    (await repo.listAudits(query)).map((row) => ({
      id: row.id,
      kind: "audit",
      title: row.startUrl,
      detail: `${row.isScheduled ? "Scheduled" : "Manual"}, ${row.pagesCrawled} pages crawled`,
      status: row.status,
      // The raw message stays on the server, as on the audit's own page.
      error:
        row.status === "failed"
          ? `The audit stopped early. Code: ${row.errorCode ?? "unknown"}`
          : null,
      startedAtMs: toMs(row.startedAt),
      finishedAtMs: toMsOrNull(row.completedAt),
      targetId: row.id,
    })),
  rank_check: async (query) =>
    (await repo.listRankChecks(query)).map((row) => ({
      ...rankOutcome(row.status, row.errorMessage),
      id: row.id,
      kind: "rank_check",
      title: row.domain,
      detail: `${row.source === "gsc" ? "Search Console" : "Live Google results"}, ${row.keywordsChecked} of ${row.keywordsTotal} keywords`,
      startedAtMs: toMs(row.startedAt),
      finishedAtMs: toMsOrNull(row.completedAt),
      targetId: row.configId,
    })),
  ai_run: async (query) =>
    (await repo.listAiRuns(query)).map((row) => ({
      id: row.id,
      kind: "ai_run",
      title: AI_TRIGGERS[row.trigger],
      detail: `${row.answered} of ${row.answers} answers`,
      status: toStatus(row.status),
      error: publicAiAnswerError(row.error),
      startedAtMs: toMs(row.createdAt),
      finishedAtMs: toMsOrNull(row.completedAt),
      targetId: null,
    })),
  map_check: async (query) =>
    (await repo.listMapChecks(query)).map((row) => ({
      id: row.id,
      kind: "map_check",
      title: row.title,
      detail: null,
      status: toStatus(row.status),
      error: row.error,
      startedAtMs: toMs(row.createdAt),
      finishedAtMs: toMsOrNull(row.completedAt),
      targetId: row.trackerId,
    })),
  // A report is saved in one write, so it can't be a problem.
  report: async (query) =>
    query.problemsOnly
      ? []
      : (await repo.listReports(query)).map((row) => ({
          id: row.id,
          kind: "report",
          title: row.title,
          detail: `Saved by ${row.createdBy}`,
          status: "completed",
          error: null,
          startedAtMs: toMs(row.updatedAt),
          finishedAtMs: null,
          targetId: row.id,
        })),
  publishing: async (query) =>
    (await repo.listPublishing(query)).map((row) => ({
      id: row.id,
      kind: "publishing",
      title: row.title || "Erased",
      detail: row.origin,
      status: PUBLISH_STATUS[row.state],
      error: row.failureCode ? `Code: ${row.failureCode}` : null,
      startedAtMs: row.lastAttemptAtMs,
      finishedAtMs: null,
      targetId: null,
    })),
  skill: async (query) =>
    (await repo.listSkillRuns(query)).flatMap((row) =>
      row.lastRunAt && row.lastStatus
        ? {
            id: row.id,
            kind: "skill" as const,
            title: row.skillName,
            detail: "Latest scheduled run",
            status: SKILL_STATUS[row.lastStatus],
            error: row.lastMessage,
            startedAtMs: toMs(row.lastRunAt),
            finishedAtMs: null,
            targetId: null,
          }
        : [],
    ),
};

/** What ran in a project, newest first, across every feature that records runs. */
async function listActivity(input: {
  projectId: string;
  kind?: ActivityKind;
  problemsOnly: boolean;
  limit: number;
}): Promise<{ entries: ActivityEntry[]; hasMore: boolean }> {
  // Any one source could hold all of the newest entries, so each is read to
  // the full limit, plus one row that says whether older entries exist.
  const query = {
    projectId: input.projectId,
    problemsOnly: input.problemsOnly,
    limit: input.limit + 1,
  };
  const selected = input.kind ? [loaders[input.kind]] : Object.values(loaders);
  const entries = sortBy(
    (await Promise.all(selected.map((load) => load(query)))).flat(),
    [(entry) => entry.startedAtMs, "desc"],
  );
  return {
    entries: entries.slice(0, input.limit),
    hasMore: entries.length > input.limit,
  };
}

export const ActivityService = { listActivity } as const;
