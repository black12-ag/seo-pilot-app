import { createFileRoute } from "@tanstack/react-router";
import { publicPageResponse } from "@/server/lib/publicPageResponse";

export const Route = createFileRoute("/pricing")({
  server: {
    handlers: {
      GET: ({ request }) => publicPageResponse(request, "/pricing"),
    },
  },
});
