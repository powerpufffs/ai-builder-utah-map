// oxlint-disable eslint/max-lines
// oxlint-disable eslint/no-await-in-loop

import os from "node:os";
import "dotenv/config";
import { and, asc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import { getDb, getDbPool } from "@/server/db/client";
import { companies, companyLocations } from "@/server/db/schema";

type CliOptions = {
  acceptScore: number;
  allowRoadCenterlines: boolean;
  concurrency?: number;
  dryRun: boolean;
  limit?: number;
  minScore: number;
  offset: number;
  refresh: boolean;
  slugs: string[];
};

type LocationRow = {
  addressLine1: string | null;
  city: string | null;
  companyId: string;
  country: string;
  fullAddress: string | null;
  geocodeStatus: string;
  latitude: number | null;
  locationId: string;
  longitude: number | null;
  name: string;
  postalCode: string | null;
  slug: string;
  state: string;
};

type GeocodeInput = {
  displayAddress: string;
  street: string;
  zone: string;
};

type UgrcGeocodeResult = {
  addressGrid?: string;
  inputAddress?: string;
  locator?: string;
  location?: {
    x?: number;
    y?: number;
  };
  matchAddress?: string;
  score?: number;
  scoreDifference?: number;
  standardizedAddress?: string;
};

type UgrcGeocodeResponse = {
  result?: UgrcGeocodeResult | null;
  status?: number;
  [key: string]: unknown;
};

type JobResult =
  | {
      company: string;
      locationId: string;
      precision: string;
      score: number | null;
      status: "accepted";
    }
  | {
      company: string;
      locationId: string;
      reason: string;
      score: number | null;
      status: "needs_review";
    }
  | {
      company: string;
      locationId: string;
      reason: string;
      status: "failed" | "skipped";
    };

const DEFAULT_ACCEPT_SCORE = 90;
const DEFAULT_MIN_SCORE = 90;
const GEOCODE_SOURCE_URL =
  "https://api.mapserv.utah.gov/docs/v1/endpoints/geocoding/";
const UGRC_GEOCODE_BASE_URL =
  process.env.UGRC_GEOCODER_URL ??
  "https://api.mapserv.utah.gov/api/v1/geocode";
const USER_AGENT =
  "StartupStateGeocodeEnrichment/1.0 (+https://startup.utah.gov; one-time location enrichment)";

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const concurrency =
    options.concurrency ?? Math.min(os.availableParallelism(), 8);
  const rows = await loadLocations(options);
  const jobs = rows.map((row) => ({
    input: buildGeocodeInput(row),
    row,
  }));

  if (options.dryRun) {
    writeDryRun({ concurrency, jobs, options });
    return;
  }

  if (!process.env.UGRC_API_KEY) {
    throw new Error("UGRC_API_KEY is required to geocode locations.");
  }

  const startedAt = Date.now();
  const totals = await runPool(jobs, concurrency, (job) =>
    enrichLocation(job.row, job.input, options),
  );

  process.stdout.write(
    JSON.stringify(
      {
        durationMs: Date.now() - startedAt,
        totalLocations: rows.length,
        ...totals,
      },
      null,
      2,
    ) + "\n",
  );
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    acceptScore: DEFAULT_ACCEPT_SCORE,
    allowRoadCenterlines: false,
    dryRun: false,
    minScore: DEFAULT_MIN_SCORE,
    offset: 0,
    refresh: false,
    slugs: [],
  };

  for (const arg of argv) {
    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }

    if (arg === "--refresh") {
      options.refresh = true;
      continue;
    }

    if (arg === "--allow-road-centerlines") {
      options.allowRoadCenterlines = true;
      continue;
    }

    const [key = "", value] = arg.split("=", 2);

    if (!key.startsWith("--") || !value) {
      continue;
    }

    switch (key) {
      case "--accept-score":
        options.acceptScore =
          parseBoundedInt(value, 0, 100) ?? DEFAULT_ACCEPT_SCORE;
        break;
      case "--concurrency":
        {
          const concurrency = parsePositiveInt(value);

          if (concurrency) {
            options.concurrency = concurrency;
          }
        }
        break;
      case "--limit":
        {
          const limit = parsePositiveInt(value);

          if (limit) {
            options.limit = limit;
          }
        }
        break;
      case "--min-score":
        options.minScore = parseBoundedInt(value, 0, 100) ?? DEFAULT_MIN_SCORE;
        break;
      case "--offset":
        options.offset = parsePositiveInt(value) ?? 0;
        break;
      case "--slug":
        options.slugs.push(
          ...value
            .split(",")
            .map((slug) => slug.trim())
            .filter(Boolean),
        );
        break;
      default:
        break;
    }
  }

  return options;
}

function parsePositiveInt(value: string) {
  const parsed = Number.parseInt(value, 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseBoundedInt(value: string, min: number, max: number) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return undefined;
  }

  return parsed;
}

async function loadLocations(options: CliOptions) {
  const db = getDb();
  const filters: SQL[] = [
    isNull(companies.archivedAt),
    eq(companyLocations.state, "UT"),
    eq(companyLocations.country, "US"),
  ];

  if (options.slugs.length > 0) {
    filters.push(inArray(companies.slug, options.slugs));
  }

  let query = db
    .select({
      addressLine1: companyLocations.addressLine1,
      city: companyLocations.city,
      companyId: companies.id,
      country: companyLocations.country,
      fullAddress: companyLocations.fullAddress,
      geocodeStatus: companyLocations.geocodeStatus,
      latitude: companyLocations.latitude,
      locationId: companyLocations.id,
      longitude: companyLocations.longitude,
      name: companies.name,
      postalCode: companyLocations.postalCode,
      slug: companies.slug,
      state: companyLocations.state,
    })
    .from(companyLocations)
    .innerJoin(companies, eq(companyLocations.companyId, companies.id))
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

function buildGeocodeInput(row: LocationRow): GeocodeInput | null {
  const street = cleanStreet(row.addressLine1);
  const zone = cleanPostalZone(row.postalCode) ?? cleanZone(row.city);

  if (!street || !zone) {
    return null;
  }

  if (!/\b\d+\b/.test(street)) {
    return null;
  }

  return {
    displayAddress: [street, zone, row.state].filter(Boolean).join(", "),
    street,
    zone,
  };
}

function cleanStreet(value: string | null) {
  if (!value) {
    return null;
  }

  const cleaned = value
    .replace(/\s+/g, " ")
    .replace(
      /\s*,?\s+(?:suite|ste\.?|unit|apt|apartment|floor|fl\.?|room|rm\.?)\s*#?[\w-]+.*$/i,
      "",
    )
    .replace(/\s*,?\s+#\s*[\w-]+.*$/i, "")
    .replace(/[,.]\s*$/g, "")
    .trim();

  return cleaned || null;
}

function cleanZone(value: string | null) {
  const cleaned = value?.replace(/\s+/g, " ").trim();

  return cleaned || null;
}

function cleanPostalZone(value: string | null) {
  const cleaned = cleanZone(value);

  if (!cleaned) {
    return null;
  }

  const postalCode = cleaned.match(/\b\d{5}(?:-\d{4})?\b/)?.[0] ?? null;

  if (!postalCode || !postalCode.startsWith("84")) {
    return null;
  }

  return postalCode.slice(0, 5);
}

async function enrichLocation(
  row: LocationRow,
  input: GeocodeInput | null,
  options: CliOptions,
): Promise<JobResult> {
  if (row.latitude !== null && row.longitude !== null && !options.refresh) {
    return {
      company: row.slug,
      locationId: row.locationId,
      reason: "existing stored coordinates",
      status: "skipped",
    };
  }

  if (!input) {
    await markLocationSkipped(row, "missing street address or zone");

    return {
      company: row.slug,
      locationId: row.locationId,
      reason: "missing street address or zone",
      status: "skipped",
    };
  }

  try {
    const response = await geocodeWithUgrc(input, options);
    const assessment = assessGeocode(response, options);

    if (assessment.status === "accepted") {
      await updateAcceptedLocation(row, input, response, assessment, options);

      return {
        company: row.slug,
        locationId: row.locationId,
        precision: assessment.precision,
        score: assessment.score,
        status: "accepted",
      };
    }

    await updateReviewLocation(
      row,
      input,
      response,
      assessment.reason,
      options,
    );

    return {
      company: row.slug,
      locationId: row.locationId,
      reason: assessment.reason,
      score: scoreFromResponse(response),
      status: "needs_review",
    };
  } catch (error) {
    await updateFailedLocation(row, input, String(error));

    return {
      company: row.slug,
      locationId: row.locationId,
      reason: String(error),
      status: "failed",
    };
  }
}

async function geocodeWithUgrc(input: GeocodeInput, options: CliOptions) {
  const url = new URL(
    `${UGRC_GEOCODE_BASE_URL}/${encodeURIComponent(input.street)}/${encodeURIComponent(
      input.zone,
    )}`,
  );
  url.searchParams.set("apikey", process.env.UGRC_API_KEY ?? "");
  url.searchParams.set("acceptScore", String(options.acceptScore));
  url.searchParams.set("locators", "all");
  url.searchParams.set("scoreDifference", "true");
  url.searchParams.set("spatialReference", "4326");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(`UGRC request failed with HTTP ${response.status}`);
  }

  if (!isUgrcGeocodeResponse(payload)) {
    throw new Error("UGRC returned an empty or invalid response.");
  }

  return payload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUgrcGeocodeResponse(value: unknown): value is UgrcGeocodeResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    !("result" in value) || value.result === null || isRecord(value.result)
  );
}

function assessGeocode(
  response: UgrcGeocodeResponse,
  options: CliOptions,
):
  | {
      latitude: number;
      longitude: number;
      precision: "address_point" | "road_centerline";
      score: number;
      status: "accepted";
    }
  | { reason: string; status: "needs_review" } {
  const result = response.result;

  if (!result) {
    return { reason: "no UGRC geocode result", status: "needs_review" };
  }

  const longitude = result.location?.x;
  const latitude = result.location?.y;
  const score = result.score;

  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    typeof score !== "number"
  ) {
    return {
      reason: "UGRC response missing coordinates or score",
      status: "needs_review",
    };
  }

  if (!isUtahCoordinate(latitude, longitude)) {
    return {
      reason: "UGRC response outside Utah bounds",
      status: "needs_review",
    };
  }

  if (score < options.minScore) {
    return {
      reason: `UGRC score ${score} below minimum ${options.minScore}`,
      status: "needs_review",
    };
  }

  if (result.scoreDifference === 0) {
    return {
      reason: "UGRC returned a tied top candidate",
      status: "needs_review",
    };
  }

  const locator = result.locator?.toLowerCase() ?? "";

  if (locator.includes("addresspoints")) {
    return {
      latitude,
      longitude,
      precision: "address_point",
      score,
      status: "accepted",
    };
  }

  if (locator.includes("roadcenterlines") && options.allowRoadCenterlines) {
    return {
      latitude,
      longitude,
      precision: "road_centerline",
      score,
      status: "accepted",
    };
  }

  return {
    reason: result.locator
      ? `UGRC locator ${result.locator} requires review`
      : "UGRC locator missing",
    status: "needs_review",
  };
}

function isUtahCoordinate(latitude: number, longitude: number) {
  return (
    latitude >= 36.8 &&
    latitude <= 42.2 &&
    longitude >= -114.2 &&
    longitude <= -108.8
  );
}

function scoreFromResponse(response: UgrcGeocodeResponse) {
  return typeof response.result?.score === "number"
    ? response.result.score
    : null;
}

async function updateAcceptedLocation(
  row: LocationRow,
  input: GeocodeInput,
  response: UgrcGeocodeResponse,
  assessment: {
    latitude: number;
    longitude: number;
    precision: string;
    score: number;
  },
  options: CliOptions,
) {
  const result = response.result;

  await getDb()
    .update(companyLocations)
    .set({
      geocodeInput: input.displayAddress,
      geocodeLocator: result?.locator ?? null,
      geocodeMatchAddress: result?.matchAddress ?? null,
      geocodePayload: sanitizePayload(input, response, options),
      geocodePrecision: assessment.precision,
      geocodeProvider: "ugrc",
      geocodeScore: assessment.score,
      geocodeSourceUrl: GEOCODE_SOURCE_URL,
      geocodeStatus: "accepted",
      geocodedAt: new Date(),
      latitude: assessment.latitude,
      longitude: assessment.longitude,
      updatedAt: new Date(),
    })
    .where(eq(companyLocations.id, row.locationId));
}

async function updateReviewLocation(
  row: LocationRow,
  input: GeocodeInput,
  response: UgrcGeocodeResponse,
  reason: string,
  options: CliOptions,
) {
  const result = response.result;

  await getDb()
    .update(companyLocations)
    .set({
      geocodeInput: input.displayAddress,
      geocodeLocator: result?.locator ?? null,
      geocodeMatchAddress: result?.matchAddress ?? null,
      geocodePayload: {
        ...sanitizePayload(input, response, options),
        reviewReason: reason,
      },
      geocodePrecision: null,
      geocodeProvider: "ugrc",
      geocodeScore: scoreFromResponse(response),
      geocodeSourceUrl: GEOCODE_SOURCE_URL,
      geocodeStatus: "needs_review",
      geocodedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(companyLocations.id, row.locationId));
}

async function updateFailedLocation(
  row: LocationRow,
  input: GeocodeInput,
  reason: string,
) {
  await getDb()
    .update(companyLocations)
    .set({
      geocodeInput: input.displayAddress,
      geocodePayload: {
        error: reason,
        request: {
          street: input.street,
          zone: input.zone,
        },
      },
      geocodeProvider: "ugrc",
      geocodeSourceUrl: GEOCODE_SOURCE_URL,
      geocodeStatus: "failed",
      geocodedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(companyLocations.id, row.locationId));
}

async function markLocationSkipped(row: LocationRow, reason: string) {
  await getDb()
    .update(companyLocations)
    .set({
      geocodePayload: { reason },
      geocodeStatus: "skipped",
      updatedAt: new Date(),
    })
    .where(eq(companyLocations.id, row.locationId));
}

function sanitizePayload(
  input: GeocodeInput,
  response: UgrcGeocodeResponse,
  options: CliOptions,
): Record<string, unknown> {
  return {
    request: {
      acceptScore: options.acceptScore,
      locators: "all",
      spatialReference: 4326,
      street: input.street,
      zone: input.zone,
    },
    response,
  };
}

async function runPool(
  jobs: { input: GeocodeInput | null; row: LocationRow }[],
  concurrency: number,
  worker: (job: {
    input: GeocodeInput | null;
    row: LocationRow;
  }) => Promise<JobResult>,
) {
  const totals = {
    accepted: 0,
    failed: 0,
    needsReview: 0,
    skipped: 0,
  };
  let nextIndex = 0;

  async function runWorker() {
    for (;;) {
      const index = nextIndex;
      nextIndex += 1;

      const job = jobs[index];

      if (!job) {
        return;
      }

      const result = await worker(job);

      switch (result.status) {
        case "accepted":
          totals.accepted += 1;
          break;
        case "failed":
          totals.failed += 1;
          break;
        case "needs_review":
          totals.needsReview += 1;
          break;
        case "skipped":
          totals.skipped += 1;
          break;
        default:
          break;
      }

      if (result.status !== "skipped" || (index + 1) % 25 === 0) {
        process.stdout.write(
          JSON.stringify({
            completed: index + 1,
            result,
            total: jobs.length,
          }) + "\n",
        );
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, jobs.length) }, () =>
      runWorker(),
    ),
  );

  return totals;
}

function writeDryRun(input: {
  concurrency: number;
  jobs: { input: GeocodeInput | null; row: LocationRow }[];
  options: CliOptions;
}) {
  const eligible = input.jobs.filter((job) => Boolean(job.input));

  process.stdout.write(
    JSON.stringify(
      {
        acceptScore: input.options.acceptScore,
        allowRoadCenterlines: input.options.allowRoadCenterlines,
        concurrency: input.concurrency,
        eligible: eligible.length,
        minScore: input.options.minScore,
        sample: input.jobs.slice(0, 12).map((job) => ({
          company: job.row.slug,
          fullAddress: job.row.fullAddress,
          geocodeInput: job.input,
          hasCoordinates:
            job.row.latitude !== null && job.row.longitude !== null,
          skippedReason: job.input ? null : "missing street address or zone",
        })),
        totalLocations: input.jobs.length,
      },
      null,
      2,
    ) + "\n",
  );
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getDbPool().end();
  });
