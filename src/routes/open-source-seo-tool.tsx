import { createFileRoute } from "@tanstack/react-router";
import { publicPageResponse } from "@/server/lib/publicPageResponse";

export const Route = createFileRoute("/open-source-seo-tool")({
  server: {
    handlers: {
      GET: ({ request }) =>
        publicPageResponse(request, "/open-source-seo-tool"),
    },
  },
});
