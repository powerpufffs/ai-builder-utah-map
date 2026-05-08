import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { getDb } from "@/server/db/client";
import * as schema from "@/server/db/schema";

const devSecret =
  "startup-state-local-dev-auth-secret-please-set-better-auth-secret";

function isProductionBuild() {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build"
  );
}

function getAuthSecret() {
  const secret = process.env.BETTER_AUTH_SECRET ?? process.env.AUTH_SECRET;

  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production" && !isProductionBuild()) {
    throw new Error("BETTER_AUTH_SECRET is required in production.");
  }

  return devSecret;
}

function getBaseUrl() {
  return (
    process.env.BETTER_AUTH_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000"
  );
}

async function sendMagicLink(email: string, url: string) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Startup State <noreply@example.com>";

  if (!resendApiKey) {
    if (process.env.NODE_ENV !== "production") {
      process.stdout.write(`[auth] Magic link for ${email}: ${url}\n`);
      return;
    }

    throw new Error("RESEND_API_KEY is required to send magic links.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    body: JSON.stringify({
      from,
      html: [
        "<p>Sign in to Startup State.</p>",
        `<p><a href="${url}">Open your secure sign-in link</a></p>`,
        "<p>This link expires automatically.</p>",
      ].join(""),
      subject: "Your Startup State sign-in link",
      text: `Sign in to Startup State: ${url}`,
      to: email,
    }),
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Resend failed with ${response.status}.`);
  }
}

export const auth = betterAuth({
  account: {
    modelName: "auth_accounts",
  },
  advanced: {
    database: {
      generateId: false,
    },
  },
  baseURL: getBaseUrl(),
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema: {
      ...schema,
      account: schema.authAccounts,
      auth_accounts: schema.authAccounts,
      auth_sessions: schema.authSessions,
      auth_verifications: schema.authVerifications,
      session: schema.authSessions,
      user: schema.users,
      users: schema.users,
      verification: schema.authVerifications,
    },
  }),
  plugins: [
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        await sendMagicLink(email, url);
      },
    }),
    nextCookies(),
  ],
  secret: getAuthSecret(),
  session: {
    modelName: "auth_sessions",
  },
  trustedOrigins: [getBaseUrl()],
  user: {
    fields: {
      image: "avatarUrl",
    },
    modelName: "users",
  },
  verification: {
    modelName: "auth_verifications",
  },
});
