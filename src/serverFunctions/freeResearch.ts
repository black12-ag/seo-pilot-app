import { createServerFn } from "@tanstack/react-start";
import { FreeResearchService } from "@/server/features/free-research/services/FreeResearchService";
import { requireProjectContext } from "@/serverFunctions/middleware";
import {
  freeDomainOverviewInputSchema,
  freeKeywordGapInputSchema,
} from "@/types/schemas/freeResearch";

// Both read public pages with our own crawler: no provider call, no charge.
export const runFreeKeywordGap = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(freeKeywordGapInputSchema)
  .handler(({ data, context }) =>
    FreeResearchService.keywordGap(context.project, data.competitors),
  );

export const getFreeDomainOverview = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(freeDomainOverviewInputSchema)
  .handler(({ data, context }) =>
    FreeResearchService.domainOverview(context.project, data.domain),
  );
