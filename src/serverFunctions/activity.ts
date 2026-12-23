import { createServerFn } from "@tanstack/react-start";
import { ActivityService } from "@/server/features/activity/services/ActivityService";
import { requireProjectContext } from "@/serverFunctions/middleware";
import { activityLogInputSchema } from "@/types/schemas/activity";

export const listActivity = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(activityLogInputSchema)
  .handler(({ data, context }) =>
    ActivityService.listActivity({
      projectId: context.projectId,
      kind: data.kind,
      problemsOnly: data.problemsOnly,
      limit: data.limit,
    }),
  );
