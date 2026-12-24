import { createFileRoute } from "@tanstack/react-router";
import { publicPageResponse } from "@/server/lib/publicPageResponse";

export const Route = createFileRoute("/features/$feature")({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        publicPageResponse(request, `/features/${params.feature}`),
    },
  },
});
