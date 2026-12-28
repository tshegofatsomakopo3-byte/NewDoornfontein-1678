import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router — typed end-to-end via the clients
// (web: src/web/lib/api.ts, mobile: lib/api.ts).
// Keep each routes/ file under 500 lines (`bun run lint` enforces this);
// split into more feature files as they grow.
// Patterns and examples: skills/app/references/api.md
import { auth } from "./auth";
import { work } from "./routes/workspace";
import { dashboard } from "./routes/dashboard";
import { billing, yocoWebhook } from "./routes/billing";
import { studio } from "./routes/studio";
import { publicStore as store } from "./routes/public-store";
import { operations } from "./routes/operations";
export const router = {
  work,
  dashboard,
  billing,
  studio,
  store,
  operations,
  ping,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.post("/api/webhooks/yoco", yocoWebhook);
// Rare plain-HTTP endpoints (webhooks, streaming, the Better Auth handler)
// register here with full paths, e.g. app.post("/api/webhooks/example", ...)

export default app;
