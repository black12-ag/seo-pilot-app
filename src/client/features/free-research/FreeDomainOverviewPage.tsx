import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/client/components/EmptyState";
import { PageHeader } from "@/client/components/PageHeader";
import { QueryState } from "@/client/components/QueryState";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { Button } from "@/client/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/client/components/ui/card";
import { Input } from "@/client/components/ui/input";
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/client/components/ui/table";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { getFreeDomainOverview } from "@/serverFunctions/freeResearch";
import { FreeSourceNotice } from "./FreeSourceNotice";

type Overview = Awaited<ReturnType<typeof getFreeDomainOverview>>;

const PROBLEMS = {
  unreachable: {
    title: "The site didn't answer",
    description: "Check the address, or try again in a few minutes.",
  },
  robots: {
    title: "This site asks crawlers not to read it",
    description: "Its robots.txt blocks us, and we follow it.",
  },
};

/** Domain Overview with no DataForSEO key: what a site publishes. */
export function FreeDomainOverviewPage({
  projectId,
  domain,
  onDomainChange,
}: {
  projectId: string;
  domain: string;
  onDomainChange: (domain: string) => void;
}) {
  const ownDomain = useQuery(projectsQueryOptions()).data?.find(
    (project) => project.id === projectId,
  )?.domain;
  const [typed, setTyped] = useState<string | null>(null);
  const address = typed ?? (domain || (ownDomain ?? ""));
  const query = useQuery({
    queryKey: ["freeDomainOverview", projectId, domain],
    queryFn: () => getFreeDomainOverview({ data: { projectId, domain } }),
    enabled: Boolean(domain),
    retry: false,
    refetchOnWindowFocus: false,
  });

  return (
    <div className="overflow-auto px-4 py-4 pb-24 md:px-6 md:py-6 md:pb-8">
      <div className="mx-auto max-w-6xl space-y-4">
        <PageHeader
          title="Domain Overview"
          description="See what any website publishes, how big it is and who links to it."
        />
        <FreeSourceNotice
          title="Free: read from the site's public pages"
          keyAdds="Traffic, top keywords and rankings"
        >
          We read its sitemap and up to 20 pages, and only what its robots.txt
          allows.
        </FreeSourceNotice>
        <Card>
          <CardContent>
            <form
              noValidate
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                const next = address.trim();
                if (!next) return;
                setTyped(null);
                if (next === domain) void query.refetch();
                else onDomainChange(next);
              }}
            >
              <Input
                aria-label="Website"
                placeholder="example.com"
                value={address}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(event) => setTyped(event.target.value)}
              />
              <Button type="submit" pending={query.isFetching}>
                Look up
              </Button>
            </form>
            {query.isFetching ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Reading the site. This can take up to a minute.
              </p>
            ) : null}
          </CardContent>
        </Card>
        {domain ? (
          <QueryState
            query={query}
            errorFallback="Couldn't read this site. Please try again."
          >
            {(site) =>
              site.problem ? (
                <EmptyState kind="error" {...PROBLEMS[site.problem]} />
              ) : (
                <OverviewResult projectId={projectId} site={site} />
              )
            }
          </QueryState>
        ) : null}
      </div>
    </div>
  );
}

function sitemapSize(site: Overview) {
  if (site.sitemap === "absent") return "No sitemap";
  if (site.sitemap === "unknown") return "Not found";
  const pages = site.sitemapPages.toLocaleString();
  return site.sitemapPages >= site.sitemapLimit ? `${pages}+` : pages;
}

function OverviewResult({
  projectId,
  site,
}: {
  projectId: string;
  site: Overview;
}) {
  const stats = [
    { label: "Pages in its sitemap", value: sitemapSize(site) },
    { label: "Pages read", value: site.pages.length.toLocaleString() },
    {
      label: "Sites linking to it",
      value: site.referringDomains?.toLocaleString() ?? "No data yet",
    },
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value }) => (
          <Card key={label}>
            <CardContent>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="text-2xl font-semibold tabular-nums">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Read {new Date(site.readAt).toLocaleString()}, and kept for a day.{" "}
        {site.isOwnSite ? (
          <>
            For your own clicks and queries, open{" "}
            <Link
              to="/p/$projectId/search-performance"
              params={{ projectId }}
              className="underline"
            >
              GSC Insights
            </Link>
            .
          </>
        ) : null}
        {site.referringDomains === null ? (
          <>
            {" "}
            Linking sites come from{" "}
            <Link
              to="/p/$projectId/backlinks"
              params={{ projectId }}
              className="underline"
            >
              free backlinks
            </Link>
            , for your site and saved competitors.
          </>
        ) : null}
      </p>
      {site.sections.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Largest sections</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {site.sections.map(({ path, pages }) => (
                <li key={path}>
                  <span className="font-medium break-all">{path}</span>{" "}
                  <span className="text-muted-foreground">
                    {pages.toLocaleString()} {pages === 1 ? "page" : "pages"}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
      <TableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Page</TableHead>
              <TableHead>What it's about</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {site.pages.map((page) => (
              <TableRow key={page.url}>
                <TableCell className="max-w-64 align-top whitespace-normal">
                  <SafeExternalLink
                    url={page.url}
                    label={new URL(page.url).pathname}
                    className="inline-flex items-center gap-1 break-all underline"
                  />
                </TableCell>
                <TableCell className="align-top whitespace-normal">
                  <p className="font-medium">{page.title || "No title"}</p>
                  <p className="text-muted-foreground">
                    {page.description || "No description"}
                  </p>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </div>
  );
}
