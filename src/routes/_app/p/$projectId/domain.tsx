import {
  createFileRoute,
  stripSearchParams,
  useNavigate,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/client/components/ui/skeleton";
import { dataforseoStatusQueryOptions } from "@/client/features/dataforseo/useDataforseoStatus";
import { FreeDomainOverviewPage } from "@/client/features/free-research/FreeDomainOverviewPage";
import { DomainOverviewPage } from "@/client/features/domain/DomainOverviewPage";
import {
  DEFAULT_DOMAIN_KEYWORDS_PAGE_SIZE,
  domainSearchSchema,
} from "@/types/schemas/domain";
import { getDomainRouteState } from "@/client/features/domain/domainRouteState";
import { useProjectMarket } from "@/client/features/projects/useProjectMarket";

const DEFAULT_DOMAIN_SEARCH = {
  domain: "",
  sort: "traffic",
  order: undefined,
  tab: "keywords",
  page: 1,
  size: DEFAULT_DOMAIN_KEYWORDS_PAGE_SIZE,
  include: "",
  exclude: "",
  minTraffic: undefined,
  maxTraffic: undefined,
  minVol: undefined,
  maxVol: undefined,
  minCpc: undefined,
  maxCpc: undefined,
  minKd: undefined,
  maxKd: undefined,
  minRank: undefined,
  maxRank: undefined,
  pInclude: "",
  pExclude: "",
  pMinTraffic: undefined,
  pMaxTraffic: undefined,
  pMinVol: undefined,
  pMaxVol: undefined,
} as const;

export const Route = createFileRoute("/_app/p/$projectId/domain")({
  validateSearch: domainSearchSchema,
  search: {
    middlewares: [stripSearchParams(DEFAULT_DOMAIN_SEARCH)],
  },
  component: DomainOverviewRoute,
});

function DomainOverviewRoute() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  const projectMarket = useProjectMarket(projectId);
  const routeState = getDomainRouteState(search, projectMarket);
  // With no DataForSEO key the page shows what our own crawler can read. A
  // failed check falls through to the DataForSEO page, whose calls refuse.
  const dataforseo = useQuery(dataforseoStatusQueryOptions());

  if (dataforseo.isPending)
    return (
      <div className="px-4 py-4 md:px-6 md:py-6" aria-busy>
        <Skeleton className="h-8 w-52" />
      </div>
    );
  if (dataforseo.data?.configured === false)
    return (
      <FreeDomainOverviewPage
        projectId={projectId}
        domain={search.domain ?? ""}
        onDomainChange={(domain) => void navigate({ search: { domain } })}
      />
    );

  return (
    <DomainOverviewPage
      projectId={projectId}
      onShowRecentSearches={() => {
        void navigate({
          search: () => ({}),
          replace: true,
        });
      }}
      navigate={navigate}
      routeState={routeState}
    />
  );
}
