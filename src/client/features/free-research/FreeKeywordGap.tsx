import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/client/components/EmptyState";
import { QueryError } from "@/client/components/QueryState";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { SkeletonCard } from "@/client/components/SkeletonPresets";
import { Alert, AlertDescription } from "@/client/components/ui/alert";
import { Button } from "@/client/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/client/components/ui/card";
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/client/components/ui/table";
import {
  CompetitorPicker,
  MAX_COMPETITORS,
  type SavedCompetitor,
} from "@/client/features/keyword-gap/CompetitorPicker";
import { runFreeKeywordGap } from "@/serverFunctions/freeResearch";
import { FreeSourceNotice } from "./FreeSourceNotice";

const PAGE_SIZE = 50;

type FreeGap = Awaited<ReturnType<typeof runFreeKeywordGap>>;
type TopicRow = FreeGap["missing"][number];

const PROBLEMS = {
  unreachable: "didn't answer, so it isn't in this comparison",
  robots: "asks crawlers not to read it, so it isn't in this comparison",
};

/** Keyword Gap with no DataForSEO key: topics on competitors' public pages. */
export function FreeKeywordGap({
  projectId,
  projectDomain,
  competitors,
}: {
  projectId: string;
  projectDomain: string;
  competitors: SavedCompetitor[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const gap = useMutation({
    mutationFn: (domains: string[]) =>
      runFreeKeywordGap({ data: { projectId, competitors: domains } }),
  });

  return (
    <div className="space-y-4">
      <FreeSourceNotice
        title="Free: topics from competitors' public pages"
        keyAdds="Their rankings, search volume and difficulty"
      >
        We read up to 20 pages of each site and compare their titles and
        headings with your pages and Search Console queries. This shows what
        they write about, not what they rank for.
      </FreeSourceNotice>
      <Card>
        <CardHeader>
          <CardTitle>Compare {projectDomain} with</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <CompetitorPicker
            projectDomain={projectDomain}
            saved={competitors}
            selected={selected}
            onSelectedChange={setSelected}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={selected.length === 0}
              pending={gap.isPending}
              onClick={() => gap.mutate(selected)}
            >
              Compare topics
            </Button>
            <span className="text-muted-foreground">
              {gap.isPending
                ? "Reading the sites. This can take up to a minute."
                : `Choose 1 to ${MAX_COMPETITORS} domains.`}
            </span>
          </div>
        </CardContent>
      </Card>

      {gap.isPending ? <SkeletonCard /> : null}
      {gap.isError ? (
        <QueryError
          error={gap.error}
          fallback="Couldn't compare these sites. Try again."
          onRetry={() => gap.mutate(gap.variables)}
          isRetrying={gap.isPending}
        />
      ) : null}
      {gap.isSuccess ? (
        <TopicResults
          key={gap.submittedAt}
          projectId={projectId}
          result={gap.data}
        />
      ) : null}
    </div>
  );
}

function Coverage({
  projectId,
  result,
}: {
  projectId: string;
  result: FreeGap;
}) {
  const sites = [result.own, ...result.competitors];
  return (
    <>
      <ul className="text-sm text-muted-foreground">
        {sites.map((site) => (
          <li key={site.domain}>
            {site.domain}:{" "}
            {site.problem
              ? PROBLEMS[site.problem]
              : `read ${site.pagesRead} ${site.pagesRead === 1 ? "page" : "pages"} on ${new Date(site.readAt).toLocaleDateString()}`}
          </li>
        ))}
      </ul>
      {result.searchConsoleConnected ? null : (
        <Alert>
          <AlertDescription>
            <p>
              Search Console isn't connected, so this only knows the topics on
              your pages.{" "}
              <Link
                to="/p/$projectId/search-performance"
                params={{ projectId }}
                className="underline"
              >
                Connect it
              </Link>{" "}
              to count the queries you already appear for.
            </p>
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}

function TopicResults({
  projectId,
  result,
}: {
  projectId: string;
  result: FreeGap;
}) {
  const [view, setView] = useState<"missing" | "shared">("missing");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const rows = result[view];
  const views = [
    { id: "missing", label: "Only competitors" },
    { id: "shared", label: "You cover too" },
  ] as const;

  return (
    <div className="space-y-4">
      <Coverage projectId={projectId} result={result} />
      <div className="flex flex-wrap gap-2">
        {views.map(({ id, label }) => (
          <Button
            key={id}
            size="sm"
            variant={view === id ? "default" : "outline"}
            aria-pressed={view === id}
            onClick={() => {
              setView(id);
              setVisible(PAGE_SIZE);
            }}
          >
            {label} ({result[id].length.toLocaleString()})
          </Button>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title={
            view === "missing" ? "No gaps found" : "No shared topics found"
          }
          description="Nothing matched in the titles and headings we could read."
        />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Topic</TableHead>
                <TableHead>Where they cover it</TableHead>
                {view === "shared" ? <TableHead>You</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, visible).map((row) => (
                <TopicTableRow
                  key={row.topic}
                  row={row}
                  showMatch={view === "shared"}
                />
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      {rows.length > visible ? (
        <Button
          variant="outline"
          onClick={() => setVisible((current) => current + PAGE_SIZE)}
        >
          Show more topics
        </Button>
      ) : null}
    </div>
  );
}

function TopicTableRow({
  row,
  showMatch,
}: {
  row: TopicRow;
  showMatch: boolean;
}) {
  const { match } = row;
  return (
    <TableRow>
      <TableCell className="font-medium whitespace-normal">
        {row.topic}
      </TableCell>
      <TableCell className="whitespace-normal">
        <ul className="space-y-1">
          {row.sources.slice(0, 3).map(({ domain, url }) => (
            <li key={url}>
              <SafeExternalLink
                url={url}
                label={domain + new URL(url).pathname}
                className="inline-flex items-center gap-1 break-all underline"
              />
            </li>
          ))}
          {row.sources.length > 3 ? (
            <li className="text-muted-foreground">
              and {row.sources.length - 3} more
            </li>
          ) : null}
        </ul>
      </TableCell>
      {showMatch ? (
        <TableCell className="whitespace-normal">
          {match?.text}
          <span className="block text-xs text-muted-foreground">
            {match?.url
              ? new URL(match.url).pathname
              : `Search Console query, ${match?.impressions?.toLocaleString() ?? 0} impressions`}
          </span>
        </TableCell>
      ) : null}
    </TableRow>
  );
}
