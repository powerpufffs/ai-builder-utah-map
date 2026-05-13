import { z } from "zod";

const serverEnvSchema = z
  .object({
    ADMIN_EMAILS: z.string().optional(),
    AUTH_SECRET: z.string().min(32).optional(),
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    BETTER_AUTH_URL: z.string().url().optional(),
    DATABASE_URL: z.string().url().optional(),
    DATABASE_URL2: z.string().url().optional(),
    DIRECT_DATABASE_URL: z.string().url().optional().or(z.literal("")),
    EMAIL_FROM: z.string().optional(),
    FIRECRAWL_API_KEY: z.string().optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    OPENAI_API_KEY: z.string().optional(),
    PERPLEXITY_API_KEY: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_ACCOUNT_ID: z.string().optional(),
    R2_BUCKET: z.string().optional(),
    R2_ENDPOINT: z.string().url().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
  })
  .refine((env) => env.DATABASE_URL || env.DATABASE_URL2, {
    message: "DATABASE_URL or DATABASE_URL2 is required.",
    path: ["DATABASE_URL"],
  });

const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: z.string().optional(),
  NEXT_PUBLIC_MAP_DARK_STYLE_URL: z.string().url().optional(),
  NEXT_PUBLIC_MAP_LIGHT_STYLE_URL: z.string().url().optional(),
  NEXT_PUBLIC_MAP_PROVIDER: z.enum(["maplibre", "mapbox"]).default("maplibre"),
  NEXT_PUBLIC_MAP_STYLE_URL: z.string().url().optional(),
});

export function parseServerEnv(env: NodeJS.ProcessEnv = process.env) {
  return serverEnvSchema.parse(env);
}

export function parseClientEnv(env: NodeJS.ProcessEnv = process.env) {
  return clientEnvSchema.parse(env);
}
