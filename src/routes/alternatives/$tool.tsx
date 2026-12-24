import { createFileRoute } from "@tanstack/react-router";
import { publicPageResponse } from "@/server/lib/publicPageResponse";

export const Route = createFileRoute("/alternatives/$tool")({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        publicPageResponse(request, `/alternatives/${params.tool}`),
    },
  },
});
