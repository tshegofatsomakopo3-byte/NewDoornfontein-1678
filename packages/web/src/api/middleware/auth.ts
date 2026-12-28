import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { auth } from "../auth";
export const authed = base.use(async ({ context, next }) => {
  const origin = context.headers.get("origin");
  const allowed = [
    process.env.WEBSITE_URL,
    ...(process.env.NODE_ENV !== "production"
      ? ["http://localhost:4200", "http://127.0.0.1:4200"]
      : []),
  ]
    .filter(Boolean)
    .map((u) => new URL(u!).origin);
  if (origin && !allowed.includes(origin)) throw new ORPCError("FORBIDDEN");
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  return next({ context: { user: session.user } });
});
export const admin = authed.use(async ({ context, next }) => {
  if (context.user.role !== "admin") throw new ORPCError("FORBIDDEN");
  return next();
});
