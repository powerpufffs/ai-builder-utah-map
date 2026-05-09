// oxlint-disable eslint/no-await-in-loop

import os from "node:os";
import "dotenv/config";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { getDb, getDbPool } from "@/server/db/client";
import { companies, enrichmentRuns } from "@/server/db/schema";
import { buildQueries } from "./classify";
import { processJob } from "./persistence";
import {
  DEFAULT_MAX_RESULTS,
  type CliOptions,
  type JobTotals,
  type ProviderName,
  type QueryJob,
} from "./types";

export async function main() {
  const options = parseArgs(process.argv.slice(2));
  const provider = resolveProvider(options.provider);
  const concurrency = options.concurrency ?? defaultConcurrency(provider);
  const selectedCompanies = await loadCompanies(options);
  const jobs = selectedCompanies.flatMap((company) =>
    buildQueries(company, options.queryMode).map((query) => ({
      company,
      query,
    })),
  );

  if (options.dryRun) {
    writeDryRun({ concurrency, jobs, options, provider, selectedCompanies });
    return;
  }

  const runId = await createRun({
    companyCount: selectedCompanies.length,
    concurrency,
    maxResults: options.maxResults,
    provider,
    queryMode: options.queryMode,
    ...(options.limit ? { companyLimit: options.limit } : {}),
  });
  const startedAt = Date.now();
  const totals = await runPool(jobs, concurrency, (job) =>
    processJob({
      job,
      maxResults: options.maxResults,
      provider,
      runId,
      ...(options.autoPromoteMin
        ? { autoPromoteMin: options.autoPromoteMin }
        : {}),
    }),
  );

  await getDb()
    .update(enrichmentRuns)
    .set({
      completedAt: new Date(),
      metadata: {
        companyCount: selectedCompanies.length,
        durationMs: Date.now() - startedAt,
        jobs: jobs.length,
        maxResults: options.maxResults,
        queryMode: options.queryMode,
        ...totals,
      },
      status: totals.failures > 0 ? "completed_with_errors" : "completed",
      updatedAt: new Date(),
    })
    .where(eq(enrichmentRuns.id, runId));

  process.stdout.write(
    JSON.stringify(
      {
        companyCount: selectedCompanies.length,
        concurrency,
        jobs: jobs.length,
        provider,
        runId,
        ...totals,
      },
      null,
      2,
    ) + "\n",
  );
}

function parseArgs(argv: string[]): CliOptions {
  let options: CliOptions = {
    dryRun: false,
    maxResults: DEFAULT_MAX_RESULTS,
    offset: 0,
    queryMode: "core",
    slugs: [],
  };

  for (const arg of argv) {
    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }

    const [key = "", value] = arg.split("=", 2);

    if (!key.startsWith("--") || !value) {
      continue;
    }

    options = applyArg(options, key, value);
  }

  return options;
}

function applyArg(options: CliOptions, key: string, value: string): CliOptions {
  switch (key) {
    case "--provider":
      if (
        value === "serper" ||
        value === "exa" ||
        value === "google-news" ||
        value === "gdelt"
      ) {
        return { ...options, provider: value };
      }
      return options;
    case "--limit":
      return withNumber(options, "limit", value);
    case "--offset":
      return { ...options, offset: parsePositiveInt(value) ?? 0 };
    case "--concurrency":
      return withNumber(options, "concurrency", value);
    case "--max-results":
      return {
        ...options,
        maxResults: parsePositiveInt(value) ?? DEFAULT_MAX_RESULTS,
      };
    case "--query-mode":
      if (value === "core" || value === "deep") {
        return { ...options, queryMode: value };
      }
      return options;
    case "--slug":
      return {
        ...options,
        slugs: [
          ...options.slugs,
          ...value
            .split(",")
            .map((slug) => slug.trim())
            .filter(Boolean),
        ],
      };
    case "--auto-promote-min":
      return withNumber(options, "autoPromoteMin", value);
    default:
      return options;
  }
}

function withNumber(
  options: CliOptions,
  key: "autoPromoteMin" | "concurrency" | "limit",
  value: string,
): CliOptions {
  const parsed = parsePositiveInt(value);

  if (!parsed) {
    return options;
  }

  switch (key) {
    case "autoPromoteMin":
      return { ...options, autoPromoteMin: parsed };
    case "concurrency":
      return { ...options, concurrency: parsed };
    case "limit":
      return { ...options, limit: parsed };
    default:
      return options;
  }
}

function parsePositiveInt(value: string) {
  const parsed = Number.parseInt(value, 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function resolveProvider(provider?: ProviderName): ProviderName {
  if (provider) {
    return provider;
  }

  if (process.env.SERPER_API_KEY) {
    return "serper";
  }

  if (process.env.EXA_API_KEY) {
    return "exa";
  }

  return "google-news";
}

function defaultConcurrency(provider: ProviderName) {
  const cpuWeighted = os.availableParallelism() * 2;

  switch (provider) {
    case "exa":
      return Math.min(cpuWeighted, 12);
    case "gdelt":
      return 1;
    case "google-news":
      return Math.min(cpuWeighted, 10);
    case "serper":
      return Math.min(cpuWeighted, 24);
    default:
      return Math.min(cpuWeighted, 8);
  }
}

async function loadCompanies(options: CliOptions) {
  const db = getDb();
  const filters = [isNull(companies.archivedAt)];

  if (options.slugs.length > 0) {
    filters.push(inArray(companies.slug, options.slugs));
  }

  let query = db
    .select({
      id: companies.id,
      name: companies.name,
      normalizedWebsiteDomain: companies.normalizedWebsiteDomain,
      slug: companies.slug,
      websiteUrl: companies.websiteUrl,
      yearFounded: companies.yearFounded,
    })
    .from(companies)
    .where(and(...filters))
    .orderBy(asc(companies.name))
    .$dynamic();

  if (options.limit) {
    query = query.limit(options.limit);
  }

  if (options.offset > 0) {
    query = query.offset(options.offset);
  }

  return query;
}

async function createRun(input: {
  provider: ProviderName;
  companyLimit?: number;
  concurrency: number;
  queryMode: string;
  maxResults: number;
  companyCount: number;
}) {
  const [run] = await getDb()
    .insert(enrichmentRuns)
    .values({
      concurrency: input.concurrency,
      companyLimit: input.companyLimit ?? null,
      dryRun: false,
      kind: "news_announcements",
      metadata: {
        companyCount: input.companyCount,
        maxResults: input.maxResults,
        queryMode: input.queryMode,
      },
      provider: input.provider,
      status: "running",
      updatedAt: new Date(),
    })
    .returning({ id: enrichmentRuns.id });

  if (!run) {
    throw new Error("Unable to create enrichment run.");
  }

  return run.id;
}

async function runPool(
  items: QueryJob[],
  concurrency: number,
  worker: (item: QueryJob) => Promise<JobTotals>,
) {
  const totals: JobTotals = {
    eventCandidates: 0,
    failures: 0,
    promotedEvents: 0,
    sourceCandidates: 0,
  };
  let nextIndex = 0;

  async function runWorker() {
    for (;;) {
      const index = nextIndex;
      nextIndex += 1;

      const item = items[index];

      if (!item) {
        return;
      }

      const result = await worker(item);
      totals.sourceCandidates += result.sourceCandidates;
      totals.eventCandidates += result.eventCandidates;
      totals.promotedEvents += result.promotedEvents;
      totals.failures += result.failures;

      if ((index + 1) % 25 === 0 || index + 1 === items.length) {
        process.stdout.write(
          JSON.stringify({
            completedJobs: index + 1,
            totalJobs: items.length,
            ...totals,
          }) + "\n",
        );
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () =>
      runWorker(),
    ),
  );

  return totals;
}

function writeDryRun(input: {
  concurrency: number;
  jobs: QueryJob[];
  options: CliOptions;
  provider: ProviderName;
  selectedCompanies: { length: number };
}) {
  process.stdout.write(
    JSON.stringify(
      {
        companies: input.selectedCompanies.length,
        concurrency: input.concurrency,
        jobs: input.jobs.length,
        maxResults: input.options.maxResults,
        provider: input.provider,
        sample: input.jobs.slice(0, 12).map((job) => ({
          company: job.company.slug,
          query: job.query,
        })),
      },
      null,
      2,
    ) + "\n",
  );
}

export async function closeDb() {
  await getDbPool().end();
}
