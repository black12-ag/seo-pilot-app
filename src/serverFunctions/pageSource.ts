import { createServerFn } from "@tanstack/react-start";
import { PageSourceService } from "@/server/features/page-source/services/PageSourceService";
import { requireProjectContext } from "@/serverFunctions/middleware";
import { pageSourceInputSchema } from "@/types/schemas/pageSource";

export const getPageSource = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(pageSourceInputSchema)
  .handler(({ data, context }) =>
    PageSourceService.getPageSource({
      organizationId: context.organizationId,
      projectId: context.projectId,
      url: data.url,
    }),
  );
