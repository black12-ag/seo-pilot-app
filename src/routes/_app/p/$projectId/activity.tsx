import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "@/client/components/EmptyState";
import { PageHeader } from "@/client/components/PageHeader";
import { QueryState } from "@/client/components/QueryState";
import { Button } from "@/client/components/ui/button";
import { Label } from "@/client/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { Switch } from "@/client/components/ui/switch";
import {
  ACTIVITY_LABELS,
  ActivityTable,
} from "@/client/features/activity/ActivityTable";
import { listActivity } from "@/serverFunctions/activity";
import {
  ACTIVITY_KINDS,
  ACTIVITY_MAX_ENTRIES,
  ACTIVITY_PAGE_SIZE,
} from "@/types/schemas/activity";

export const Route = createFileRoute("/_app/p/$projectId/activity")({
  validateSearch: z.object({
    kind: z.enum(ACTIVITY_KINDS).optional().catch(undefined),
    problems: z.boolean().optional().catch(undefined),
  }),
  component: ActivityPage,
});

const KIND_ITEMS = [
  { value: "all", label: "All activity" },
  ...ACTIVITY_KINDS.map((kind) => ({
    value: kind,
    label: ACTIVITY_LABELS[kind],
  })),
];

function ActivityPage() {
  const { projectId } = Route.useParams();
  const { kind, problems = false } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [limit, setLimit] = useState(ACTIVITY_PAGE_SIZE);

  const query = useQuery({
    queryKey: ["activity", projectId, kind, problems, limit],
    queryFn: () =>
      listActivity({
        data: { projectId, kind, problemsOnly: problems, limit },
      }),
    placeholderData: keepPreviousData,
    staleTime: 0,
    // Follow runs that are still going.
    refetchInterval: ({ state }) =>
      state.data?.entries.some((entry) => entry.status === "running")
        ? 15_000
        : false,
  });

  return (
    <div className="overflow-auto px-4 py-4 pb-24 md:px-6 md:py-6 md:pb-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <PageHeader
          title="Activity Log"
          description="Everything that ran in this project, newest first."
          actions={
            <Button
              variant="outline"
              pending={query.isFetching}
              onClick={() => void query.refetch()}
            >
              <RefreshCw data-icon="inline-start" />
              Refresh
            </Button>
          }
        />
        <div className="flex flex-wrap items-center gap-4">
          <Select
            items={KIND_ITEMS}
            value={kind ?? "all"}
            onValueChange={(value) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  kind: ACTIVITY_KINDS.find((item) => item === value),
                }),
              })
            }
          >
            <SelectTrigger aria-label="Type of activity" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KIND_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label>
            <Switch
              checked={problems}
              onCheckedChange={(checked) =>
                void navigate({
                  search: (prev) => ({
                    ...prev,
                    problems: checked || undefined,
                  }),
                })
              }
            />
            Problems only
          </Label>
        </div>

        <QueryState
          query={query}
          errorFallback="Couldn't load the activity log"
        >
          {({ entries, hasMore }) =>
            entries.length === 0 ? (
              kind || problems ? (
                <EmptyState
                  kind="filtered"
                  title={problems ? "No problems found" : "Nothing here yet"}
                  description="Nothing in this project matches these filters."
                />
              ) : (
                <EmptyState
                  title="Nothing has run yet"
                  description="Audits, rank checks, AI checks and reports show up here once they run."
                />
              )
            ) : (
              <div className="space-y-4">
                <ActivityTable projectId={projectId} entries={entries} />
                {hasMore && limit < ACTIVITY_MAX_ENTRIES ? (
                  <Button
                    variant="outline"
                    pending={query.isFetching}
                    onClick={() => setLimit(limit + ACTIVITY_PAGE_SIZE)}
                  >
                    Show more
                  </Button>
                ) : null}
                {hasMore && limit >= ACTIVITY_MAX_ENTRIES ? (
                  <p className="text-sm text-muted-foreground">
                    Showing the latest {ACTIVITY_MAX_ENTRIES}. Pick a type to
                    look further back.
                  </p>
                ) : null}
              </div>
            )
          }
        </QueryState>
      </div>
    </div>
  );
}
