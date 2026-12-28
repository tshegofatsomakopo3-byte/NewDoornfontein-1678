import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { runableManagedAuth } from "@runablehq/managed-auth/server";
import { db } from "./database";
const origins = [
  process.env.WEBSITE_URL,
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:4200", "http://127.0.0.1:4200"]
    : []),
]
  .filter(Boolean)
  .map((x) => new URL(x!).origin);
export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  trustedOrigins: origins,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  user: { additionalFields: { role: { type: "string", defaultValue: "user", input: false } } },
  rateLimit: { enabled: true, storage: "database", window: 60, max: 80 },
  plugins: [
    ...runableManagedAuth({
      applicationId: process.env.APPLICATION_ID!,
      issuer: process.env.VITE_RUNABLE_AUTH_ISSUER!,
    }),
  ],
});
