import { beforeEach, describe, expect, it, vi } from "vitest";

const testDb = await vi.hoisted(async () => {
  const { createAiVisibilityTestDb } =
    await import("@/server/features/ai-visibility/aiVisibilityTestDb");
  return createAiVisibilityTestDb();
});
vi.mock("cloudflare:workers", () => ({ env: { DATABASE_PROVIDER: "d1" } }));
vi.mock("@/db", () => ({ db: testDb.db }));

import { ActivityService } from "./ActivityService";

const all = { projectId: "project", problemsOnly: false, limit: 50 };

beforeEach(async () => {
  await testDb.seedProject();
  await testDb.client.executeMultiple(`
    INSERT INTO projects (id, organization_id, name, domain)
      VALUES ('other', 'organization', 'Other', 'other.test');

    INSERT INTO audits (id, project_id, started_by_user_id, start_url, status, pages_crawled, error_code, error_detail, started_at)
      VALUES
        ('audit_ok', 'project', 'user', 'https://pilotai.so/', 'completed', 12, NULL, NULL, '2026-12-20 09:00:00'),
        ('audit_bad', 'project', 'user', 'https://pilotai.so/', 'failed', 0, 'step_timeout', 'internal db host 10.0.0.4', '2026-12-20 12:00:00'),
        ('audit_other', 'other', 'user', 'https://other.test/', 'failed', 0, 'oom', 'secret', '2026-12-21 12:00:00');

    INSERT INTO rank_tracking_configs (id, project_id, domain, serp_depth, source)
      VALUES ('config', 'project', 'pilotai.so', 10, 'gsc');
    INSERT INTO rank_check_runs (id, config_id, project_id, status, keywords_total, keywords_checked, error_message, started_at)
      VALUES
        ('rank_gap', 'config', 'project', 'completed', 10, 8, 'UPSTREAM_UNAVAILABLE', '2026-12-20 10:00:00'),
        ('rank_now', 'config', 'project', 'running', 10, 2, 'provisional', '2026-12-20 13:00:00');

    INSERT INTO ai_trackers (id, project_id, created_at)
      VALUES ('tracker', 'project', '2026-12-01T00:00:00.000Z');
    INSERT INTO ai_prompts (id, tracker_id, topic, text, created_at)
      VALUES ('prompt', 'tracker', 'SEO', 'Best SEO tool?', '2026-12-01T00:00:00.000Z');
    INSERT INTO ai_runs (id, tracker_id, project_id, trigger, status, location_code, language_code, created_at)
      VALUES ('ai_part', 'tracker', 'project', 'scheduled', 'partial', 2840, 'en', '2026-12-20T11:00:00.000Z');
    INSERT INTO ai_observations (id, run_id, prompt_id, engine, branded, status, error)
      VALUES
        ('answer_ok', 'ai_part', 'prompt', 'chatgpt', 0, 'completed', NULL),
        ('answer_bad', 'ai_part', 'prompt', 'gemini', 0, 'failed', 'raw provider text');

    INSERT INTO reports (id, project_id, title, summary, html, created_by, created_by_user_id, size_bytes, created_at, updated_at)
      VALUES ('report', 'project', 'Weekly brief', 'Fine.', '<p>Hi</p>', 'SAM', 'user', 9, '2026-12-20T08:00:00.000Z', '2026-12-20T14:00:00.000Z');
  `);
});

describe("ActivityService.listActivity", () => {
  it("merges every feature's runs newest first, for one project only", async () => {
    const { entries, hasMore } = await ActivityService.listActivity(all);
    expect(entries.map((entry) => [entry.id, entry.status])).toEqual([
      ["report", "completed"],
      ["rank_now", "running"],
      ["audit_bad", "failed"],
      ["ai_part", "partial"],
      ["rank_gap", "partial"],
      ["audit_ok", "completed"],
    ]);
    expect(entries[2]?.startedAtMs).toBe(Date.UTC(2026, 11, 20, 12));
    expect(entries[3]?.detail).toBe("1 of 2 answers");
    expect(hasMore).toBe(false);
  });

  it("keeps only problems, without raw server or provider text", async () => {
    const { entries } = await ActivityService.listActivity({
      ...all,
      problemsOnly: true,
    });
    expect(entries.map((entry) => [entry.id, entry.error])).toEqual([
      ["audit_bad", "The audit stopped early. Code: step_timeout"],
      ["ai_part", "UPSTREAM_UNAVAILABLE"],
      ["rank_gap", "Some keywords had no confirmed result."],
    ]);
  });

  it("filters by kind and says when older entries exist", async () => {
    const { entries, hasMore } = await ActivityService.listActivity({
      ...all,
      kind: "audit",
      limit: 1,
    });
    expect(entries.map((entry) => entry.id)).toEqual(["audit_bad"]);
    expect(hasMore).toBe(true);
  });
});
