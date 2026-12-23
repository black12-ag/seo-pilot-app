import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  min,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  aiObservations,
  aiRuns,
  audits,
  localRankChecks,
  localRankTrackers,
  rankCheckRuns,
  rankTrackingConfigs,
  reports,
  samSkillSchedules,
  wordpressPublishRecords,
} from "@/db/schema";
import { LocalScanStatus } from "@/shared/local-seo";

// The activity log reads what each feature already records about its runs, so
// it has no table of its own. Every query is project-scoped and newest first.

export type ActivityQuery = {
  projectId: string;
  limit: number;
  problemsOnly: boolean;
};

const listAudits = ({ projectId, limit, problemsOnly }: ActivityQuery) =>
  db
    .select({
      id: audits.id,
      startUrl: audits.startUrl,
      isScheduled: audits.isScheduled,
      status: audits.status,
      pagesCrawled: audits.pagesCrawled,
      errorCode: audits.errorCode,
      startedAt: audits.startedAt,
      completedAt: audits.completedAt,
    })
    .from(audits)
    .where(
      and(
        eq(audits.projectId, projectId),
        problemsOnly ? eq(audits.status, "failed") : undefined,
      ),
    )
    .orderBy(desc(audits.startedAt), desc(audits.id))
    .limit(limit);

const listRankChecks = ({ projectId, limit, problemsOnly }: ActivityQuery) =>
  db
    .select({
      id: rankCheckRuns.id,
      configId: rankCheckRuns.configId,
      domain: rankTrackingConfigs.domain,
      source: rankTrackingConfigs.source,
      status: rankCheckRuns.status,
      keywordsChecked: rankCheckRuns.keywordsChecked,
      keywordsTotal: rankCheckRuns.keywordsTotal,
      errorMessage: rankCheckRuns.errorMessage,
      startedAt: rankCheckRuns.startedAt,
      completedAt: rankCheckRuns.completedAt,
    })
    .from(rankCheckRuns)
    .innerJoin(
      rankTrackingConfigs,
      eq(rankTrackingConfigs.id, rankCheckRuns.configId),
    )
    .where(
      and(
        eq(rankCheckRuns.projectId, projectId),
        problemsOnly
          ? or(
              eq(rankCheckRuns.status, "failed"),
              // An active run's error is provisional.
              and(
                eq(rankCheckRuns.status, "completed"),
                isNotNull(rankCheckRuns.errorMessage),
              ),
            )
          : undefined,
      ),
    )
    .orderBy(desc(rankCheckRuns.startedAt), desc(rankCheckRuns.id))
    .limit(limit);

const listAiRuns = ({ projectId, limit, problemsOnly }: ActivityQuery) =>
  db
    .select({
      id: aiRuns.id,
      trigger: aiRuns.trigger,
      status: aiRuns.status,
      createdAt: aiRuns.createdAt,
      completedAt: aiRuns.completedAt,
      answers: count(aiObservations.id),
      answered:
        sql<number>`count(case when ${aiObservations.status} = 'completed' then 1 end)`.mapWith(
          Number,
        ),
      error: min(aiObservations.error),
    })
    .from(aiRuns)
    .leftJoin(aiObservations, eq(aiObservations.runId, aiRuns.id))
    .where(
      and(
        eq(aiRuns.projectId, projectId),
        problemsOnly
          ? inArray(aiRuns.status, ["partial", "failed"])
          : undefined,
      ),
    )
    .groupBy(aiRuns.id)
    .orderBy(desc(aiRuns.createdAt), desc(aiRuns.id))
    .limit(limit);

const listMapChecks = ({ projectId, limit, problemsOnly }: ActivityQuery) =>
  db
    .select({
      id: localRankChecks.id,
      trackerId: localRankChecks.trackerId,
      title: localRankTrackers.title,
      status: localRankChecks.status,
      error: localRankChecks.error,
      createdAt: localRankChecks.createdAt,
      completedAt: localRankChecks.completedAt,
    })
    .from(localRankChecks)
    .innerJoin(
      localRankTrackers,
      eq(localRankTrackers.id, localRankChecks.trackerId),
    )
    .where(
      and(
        eq(localRankChecks.projectId, projectId),
        problemsOnly
          ? inArray(localRankChecks.status, [
              LocalScanStatus.Partial,
              LocalScanStatus.Failed,
            ])
          : undefined,
      ),
    )
    .orderBy(desc(localRankChecks.createdAt), desc(localRankChecks.id))
    .limit(limit);

/** Never selects `html`: a list of whole documents would exhaust the worker. */
const listReports = ({ projectId, limit }: ActivityQuery) =>
  db
    .select({
      id: reports.id,
      title: reports.title,
      createdBy: reports.createdBy,
      updatedAt: reports.updatedAt,
    })
    .from(reports)
    .where(eq(reports.projectId, projectId))
    .orderBy(desc(reports.updatedAt), desc(reports.id))
    .limit(limit);

const listPublishing = ({ projectId, limit, problemsOnly }: ActivityQuery) =>
  db
    .select({
      id: wordpressPublishRecords.id,
      title: wordpressPublishRecords.title,
      origin: wordpressPublishRecords.origin,
      state: wordpressPublishRecords.state,
      failureCode: wordpressPublishRecords.failureCode,
      lastAttemptAtMs: wordpressPublishRecords.lastAttemptAtMs,
    })
    .from(wordpressPublishRecords)
    .where(
      and(
        eq(wordpressPublishRecords.projectId, projectId),
        problemsOnly
          ? inArray(wordpressPublishRecords.state, [
              "failed",
              "uncertain",
              "not_found",
              "mismatch",
              "trash_uncertain",
            ])
          : undefined,
      ),
    )
    .orderBy(
      desc(wordpressPublishRecords.lastAttemptAtMs),
      desc(wordpressPublishRecords.id),
    )
    .limit(limit);

/** A schedule keeps only its latest run, so each skill appears once. */
const listSkillRuns = ({ projectId, limit, problemsOnly }: ActivityQuery) =>
  db
    .select({
      id: samSkillSchedules.id,
      skillName: samSkillSchedules.skillName,
      lastRunAt: samSkillSchedules.lastRunAt,
      lastStatus: samSkillSchedules.lastStatus,
      lastMessage: samSkillSchedules.lastMessage,
    })
    .from(samSkillSchedules)
    .where(
      and(
        eq(samSkillSchedules.projectId, projectId),
        isNotNull(samSkillSchedules.lastRunAt),
        problemsOnly
          ? inArray(samSkillSchedules.lastStatus, ["failed", "needs_ai"])
          : undefined,
      ),
    )
    .orderBy(desc(samSkillSchedules.lastRunAt), desc(samSkillSchedules.id))
    .limit(limit);

export const ActivityRepository = {
  listAudits,
  listRankChecks,
  listAiRuns,
  listMapChecks,
  listReports,
  listPublishing,
  listSkillRuns,
} as const;
