import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { EmptyState } from "@/client/components/EmptyState";
import { PageHeader } from "@/client/components/PageHeader";
import { QueryState } from "@/client/components/QueryState";
import { Button } from "@/client/components/ui/button";
import { Card, CardContent } from "@/client/components/ui/card";
import { Input } from "@/client/components/ui/input";
import { PageSourceResult } from "@/client/features/page-source/PageSourceResult";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { getPageSource } from "@/serverFunctions/pageSource";

export const Route = createFileRoute("/_app/p/$projectId/view-source")({
  validateSearch: z.object({ url: z.string().optional().catch(undefined) }),
  component: ViewSourcePage,
});

const FAILURES = {
  unreachable: "The site didn't answer. Check the address and try again.",
  too_many_redirects: "This address keeps redirecting, so no page opened.",
  not_html: "This address is a file, not a web page.",
};

function ViewSourcePage() {
  const { projectId } = Route.useParams();
  const { url } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const domain = useQuery(projectsQueryOptions()).data?.find(
    (project) => project.id === projectId,
  )?.domain;
  const [typed, setTyped] = useState<string | null>(null);
  const address = typed ?? url ?? domain ?? "";

  const query = useQuery({
    queryKey: ["pageSource", projectId, url],
    queryFn: () => getPageSource({ data: { projectId, url: url ?? "" } }),
    enabled: Boolean(url),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const submit = () => {
    let next = address.trim();
    if (!next) return;
    // "/pricing" means that page on the project's own site.
    if (next.startsWith("/") && domain) next = domain + next;
    setTyped(null);
    if (next === url) void query.refetch();
    else void navigate({ search: { url: next } });
  };

  return (
    <div className="overflow-auto px-4 py-4 pb-24 md:px-6 md:py-6 md:pb-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <PageHeader
          title="View Source"
          description="See the code a page sends before JavaScript runs. It's the first thing Google reads."
        />
        <Card>
          <CardContent>
            <form
              noValidate
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <Input
                aria-label="Page address"
                placeholder="example.com/pricing"
                value={address}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(event) => setTyped(event.target.value)}
              />
              <Button type="submit" pending={query.isFetching}>
                View source
              </Button>
            </form>
          </CardContent>
        </Card>

        {url ? (
          <QueryState
            query={query}
            errorFallback="Couldn't read this page. Please try again."
          >
            {(result) =>
              result.status === "ok" ? (
                <PageSourceResult key={query.dataUpdatedAt} page={result} />
              ) : (
                <EmptyState
                  kind="error"
                  title="No code to show"
                  description={FAILURES[result.reason]}
                />
              )
            }
          </QueryState>
        ) : null}
      </div>
    </div>
  );
}
