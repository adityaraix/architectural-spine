import { createFileRoute } from "@tanstack/react-router";
import { handleContact } from "@/services/contact/handler.server";

/**
 * HTTP wiring only; the logic is in services/contact. Provider variables are server-side only
 * (never VITE_*, which would expose them to the browser). See .env.example.
 */
export const Route = createFileRoute("/api/contact")({
  server: {
    handlers: {
      POST: ({ request }) => handleContact(request),
    },
  },
});
