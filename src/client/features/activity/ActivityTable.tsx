import { Link, linkOptions } from "@tanstack/react-router";
import { AlertCircle, CheckCircle, TriangleAlert } from "lucide-react";
import { Spinner } from "@/client/components/ui/spinner";
import { Badge } from "@/client/components/ui/badge";
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/client/components/ui/table";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import type {
  ActivityEntry,
  ActivityKind,
  ActivityStatus,
} from "@/types/schemas/activity";

export const ACTIVITY_LABELS: Record<ActivityKind, string> = {
  audit: "Site audit",
  rank_check: "Rank check",
  ai_run: "AI visibility",
  map_check: "Google Maps check",
  report: "Report",
  publishing: "Publishing",
  skill: "Scheduled skill",
};

/** The page that holds the entry's results. */
function entryLink(projectId: string, { kind, targetId }: ActivityEntry) {
  const params = { projectId };
  switch (kind) {
    case "audit":
      return linkOptions({
        to: "/p/$projectId/audit",
        params,
        search: { auditId: targetId ?? undefined },
      });
    case "rank_check":
      return linkOptions({
        to: "/p/$projectId/rank-tracking/$configId",
        params: { projectId, configId: targetId ?? "" },
      });
    case "ai_run":
      return linkOptions({ to: "/p/$projectId/ai-visibility", params });
    case "map_check":
      return linkOptions({
        to: "/p/$projectId/local-seo/$trackerId",
        params: { projectId, trackerId: targetId ?? "" },
      });
    case "report":
      return linkOptions({
        to: "/p/$projectId/reports/$reportId",
        params: { projectId, reportId: targetId ?? "" },
      });
    case "publishing":
      return linkOptions({ to: "/p/$projectId/publishing", params });
    case "skill":
      return linkOptions({ to: "/p/$projectId/skills", params });
  }
}

function StatusBadge({ status }: { status: ActivityStatus }) {
  switch (status) {
    case "running":
      return (
        <Badge variant="info">
          <Spinner /> Running
        </Badge>
      );
    case "completed":
      return (
        <Badge variant="success">
          <CheckCircle /> Done
        </Badge>
      );
    case "partial":
      return (
        <Badge variant="warning">
          <TriangleAlert /> Needs a look
        </Badge>
      );
    case "failed":
      return (
        <Badge variant="destructive">
          <AlertCircle /> Failed
        </Badge>
      );
  }
}

function formatDuration({ startedAtMs, finishedAtMs }: ActivityEntry) {
  if (finishedAtMs === null) return null;
  const seconds = Math.max(0, Math.round((finishedAtMs - startedAtMs) / 1000));
  if (seconds < 60) return `took ${seconds} sec`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60
    ? `took ${minutes} min`
    : `took ${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
}

export function ActivityTable({
  projectId,
  entries,
}: {
  projectId: string;
  entries: ActivityEntry[];
}) {
  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>What</TableHead>
            <TableHead>Details</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={`${entry.kind}:${entry.id}`}>
              <TableCell className="align-top whitespace-nowrap">
                {new Date(entry.startedAtMs).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
                <p className="text-xs text-muted-foreground">
                  {formatDuration(entry)}
                </p>
              </TableCell>
              <TableCell className="align-top whitespace-nowrap">
                {ACTIVITY_LABELS[entry.kind]}
              </TableCell>
              <TableCell className="min-w-64 align-top whitespace-normal">
                <Link
                  {...entryLink(projectId, entry)}
                  className="font-medium break-words hover:underline"
                >
                  {entry.title}
                </Link>
                {entry.detail ? (
                  <p className="text-xs text-muted-foreground">
                    {entry.detail}
                  </p>
                ) : null}
                {entry.error ? (
                  <p className="mt-1 text-xs">
                    {getStandardErrorMessage(new Error(entry.error))}
                  </p>
                ) : null}
              </TableCell>
              <TableCell className="align-top">
                <StatusBadge status={entry.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
