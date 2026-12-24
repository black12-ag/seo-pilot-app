import { createFileRoute } from "@tanstack/react-router";
import { publicPageResponse } from "@/server/lib/publicPageResponse";

export const Route = createFileRoute("/docs/mcp")({
  server: {
    handlers: {
      GET: ({ request }) => publicPageResponse(request, "/docs/mcp"),
    },
  },
});
