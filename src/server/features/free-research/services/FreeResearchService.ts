import { FreeBacklinksService } from "@/server/features/backlinks/services/FreeBacklinksService";
import { getGscKeywordIdeas } from "@/server/features/gsc/keywordIdeas";
import {
  GscNotConnectedError,
  isExpectedGrantFailure,
} from "@/server/features/gsc/services/GscService";
import { AppError } from "@/server/lib/errors";
import { parseResearchTarget } from "@/shared/researchScope";
import type { SiteSnapshot } from "@/types/schemas/freeResearch";
import { readSite } from "./siteReader";
import { compareTopics } from "./topicGap";

type ResearchProject = {
  id: string;
  domain: string | null;
  languageCode: string;
};

function ownDomain(project: ResearchProject) {
  if (!project.domain) return null;
  const parsed = parseResearchTarget(project.domain);
  return parsed.ok ? parsed.target.hostname : null;
}

/** The project's own queries, or null when Search Console isn't connected. */
async function ownQueries(projectId: string) {
  try {
    const { ideas } = await getGscKeywordIdeas({
      projectId,
      dateRange: "last_3_months",
    });
    return ideas;
  } catch (error) {
    if (error instanceof GscNotConnectedError || isExpectedGrantFailure(error))
      return null;
    throw error;
  }
}

const summary = ({ domain, pages, problem, readAt }: SiteSnapshot) => ({
  domain,
  pagesRead: pages.length,
  problem,
  readAt,
});

/**
 * Keyword Gap with no DataForSEO key: what competitors' public pages are about,
 * against the project's own pages and Search Console queries. It never says
 * what anyone ranks for.
 */
async function keywordGap(project: ResearchProject, requested: string[]) {
  const domain = ownDomain(project);
  if (!domain)
    throw new AppError("VALIDATION_ERROR", "Set this project's website first.");
  const competitors = [...new Set(requested)];
  if (competitors.includes(domain))
    throw new AppError(
      "VALIDATION_ERROR",
      "Choose a competitor other than this project's own domain.",
    );

  const [queries, own, ...sites] = await Promise.all([
    ownQueries(project.id),
    readSite(domain),
    ...competitors.map(readSite),
  ]);
  return {
    searchConsoleConnected: queries !== null,
    own: summary(own),
    competitors: sites.map(summary),
    ...compareTopics({
      own,
      queries: queries ?? [],
      competitors: sites,
      languageCode: project.languageCode,
    }),
  };
}

/** Domain Overview with no DataForSEO key: what a site publishes, and who links to it. */
async function domainOverview(project: ResearchProject, domain: string) {
  const [site, backlinks] = await Promise.all([
    readSite(domain),
    FreeBacklinksService.forProject(project, domain),
  ]);
  const { selected } = backlinks;
  return {
    ...site,
    isOwnSite: domain === ownDomain(project),
    // Prepared for the project's own site and its competitors only.
    referringDomains:
      selected?.status === "ready" ? selected.referringDomains : null,
  };
}

export const FreeResearchService = { keywordGap, domainOverview } as const;
