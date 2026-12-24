import { createServerFn } from "@tanstack/react-start";
import { requireProjectContext } from "./middleware";
import { usesOwnerServices } from "@/server/auth/owner-services";
import { AppError } from "@/server/lib/errors";
import { GoogleMapsService } from "@/server/features/local-seo/services/GoogleMapsService";
import { localProjectSchema } from "@/types/schemas/local-seo";
import { googleMapsViewportSchema } from "@/types/schemas/google-maps";

export const getLocalMapCopyright = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(localProjectSchema.extend({ viewport: googleMapsViewportSchema }))
  .handler(async ({ data, context }) => {
    if (!(await usesOwnerServices(context)))
      throw new AppError(
        "UPSTREAM_UNAVAILABLE",
        "Google Maps is not configured.",
      );
    return GoogleMapsService.getCopyright(data.viewport);
  });
