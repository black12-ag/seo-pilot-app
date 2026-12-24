import { createFileRoute } from "@tanstack/react-router";
import { publicPageResponse } from "@/server/lib/publicPageResponse";

export const Route = createFileRoute("/docs/self-hosting")({
  server: {
    handlers: {
      GET: ({ request }) => publicPageResponse(request, "/docs/self-hosting"),
    },
  },
});
