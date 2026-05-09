// oxlint-disable eslint/max-lines
// oxlint-disable eslint/no-await-in-loop

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import "dotenv/config";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { getDb, getDbPool } from "@/server/db/client";
import {
  companies,
  companySourceLinks,
  mediaAssets,
  sourceDocuments,
} from "@/server/db/schema";

type StorageMode = "public" | "remote";

type CliOptions = {
  concurrency?: number;
  dryRun: boolean;
  limit?: number;
  offset: number;
  publicDir: string;
  refresh: boolean;
  slugs: string[];
  storage: StorageMode;
};

type CompanyLogoRow = {
  id: string;
  logoUrl: string | null;
  name: string;
  normalizedWebsiteDomain: string | null;
  slug: string;
  websiteUrl: string | null;
};

type LogoCandidate = {
  discoveredVia: string;
  score: number;
  sourcePageUrl: string | null;
  sourceType:
    | "company_site"
    | "duckduckgo_favicon"
    | "favicon_im"
    | "google_favicon"
    | "logo_dev";
  url: string;
};

type ValidatedLogo = LogoCandidate & {
  bytes?: Uint8Array;
  contentType: string | null;
  finalUrl: string;
};

type JobResult =
  | { status: "found"; company: string; url: string; sourceType: string }
  | { status: "skipped"; company: string; reason: string }
  | { status: "failed"; company: string; reason: string };

const DEFAULT_PUBLIC_DIR = "public/company-logos";
const MAX_IMAGE_BYTES = 2_000_000;
const FETCH_TIMEOUT_MS = 8_000;
const USER_AGENT =
  "StartupStateLogoEnrichment/1.0 (+https://startup.utah.gov; one-time logo enrichment)";

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const concurrency =
    options.concurrency ?? Math.min(os.availableParallelism() * 2, 24);
  const rows = await loadCompanies(options);
  const startedAt = Date.now();

  if (options.dryRun) {
    process.stdout.write(
      JSON.stringify(
        {
          companies: rows.length,
          concurrency,
          sample: rows.slice(0, 12).map((row) => ({
            domain: resolveDomain(row),
            hasLogo: Boolean(row.logoUrl),
            slug: row.slug,
            websiteUrl: row.websiteUrl,
          })),
          storage: options.storage,
        },
        null,
        2,
      ) + "\n",
    );
    return;
  }

  if (options.storage === "public") {
    await mkdir(path.resolve(options.publicDir), { recursive: true });
  }

  const totals = await runPool(rows, concurrency, (company) =>
    enrichCompanyLogo(company, options),
  );

  process.stdout.write(
    JSON.stringify(
      {
        durationMs: Date.now() - startedAt,
        storage: options.storage,
        totalCompanies: rows.length,
        ...totals,
      },
      null,
      2,
    ) + "\n",
  );
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    dryRun: false,
    offset: 0,
    publicDir: DEFAULT_PUBLIC_DIR,
    refresh: false,
    slugs: [],
    storage: "remote",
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

    const [key = "", value] = arg.split("=", 2);

    if (!key.startsWith("--") || !value) {
      continue;
    }

    switch (key) {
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
      case "--offset":
        options.offset = parsePositiveInt(value) ?? 0;
        break;
      case "--public-dir":
        options.publicDir = value;
        break;
      case "--slug":
        options.slugs.push(
          ...value
            .split(",")
            .map((slug) => slug.trim())
            .filter(Boolean),
        );
        break;
      case "--storage":
        if (value === "public" || value === "remote") {
          options.storage = value;
        }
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

async function loadCompanies(options: CliOptions) {
  const db = getDb();
  const filters = [isNull(companies.archivedAt)];

  if (options.slugs.length > 0) {
    filters.push(inArray(companies.slug, options.slugs));
  }

  let query = db
    .select({
      id: companies.id,
      logoUrl: mediaAssets.url,
      name: companies.name,
      normalizedWebsiteDomain: companies.normalizedWebsiteDomain,
      slug: companies.slug,
      websiteUrl: companies.websiteUrl,
    })
    .from(companies)
    .leftJoin(
      mediaAssets,
      and(
        eq(companies.id, mediaAssets.companyId),
        eq(mediaAssets.assetType, "logo"),
      ),
    )
    .where(and(...filters))
    .orderBy(asc(companies.name))
    .$dynamic();

  if (options.limit) {
    query = query.limit(options.limit);
  }

  if (options.offset > 0) {
    query = query.offset(options.offset);
  }

  const rows = await query;
  const byId = new Map<string, CompanyLogoRow>();

  for (const row of rows) {
    const existing = byId.get(row.id);

    byId.set(row.id, {
      ...row,
      logoUrl: existing?.logoUrl ?? row.logoUrl,
    });
  }

  return [...byId.values()];
}

async function runPool(
  companiesToProcess: CompanyLogoRow[],
  concurrency: number,
  worker: (company: CompanyLogoRow) => Promise<JobResult>,
) {
  const totals = {
    failed: 0,
    found: 0,
    skipped: 0,
  };
  let nextIndex = 0;

  async function runWorker() {
    for (;;) {
      const index = nextIndex;
      nextIndex += 1;
      const company = companiesToProcess[index];

      if (!company) {
        return;
      }

      const result = await worker(company);
      totals[result.status] += 1;

      if (result.status !== "skipped" || (index + 1) % 25 === 0) {
        process.stdout.write(
          JSON.stringify({
            completed: index + 1,
            result,
            total: companiesToProcess.length,
          }) + "\n",
        );
      }
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(concurrency, companiesToProcess.length) },
      () => runWorker(),
    ),
  );

  return totals;
}

async function enrichCompanyLogo(
  company: CompanyLogoRow,
  options: CliOptions,
): Promise<JobResult> {
  if (company.logoUrl && !options.refresh) {
    return {
      company: company.slug,
      reason: "existing logo media asset",
      status: "skipped",
    };
  }

  const domain = resolveDomain(company);

  if (!domain) {
    return {
      company: company.slug,
      reason: "missing website domain",
      status: "skipped",
    };
  }

  try {
    const logo = await discoverLogo(company, domain, options);

    if (!logo) {
      return {
        company: company.slug,
        reason: "no valid logo candidate",
        status: "failed",
      };
    }

    const assetUrl =
      options.storage === "public"
        ? await writePublicLogo(company.slug, logo, options.publicDir)
        : logo.finalUrl;
    const sourceDocumentId = await upsertLogoSource(company, logo);
    const db = getDb();

    await db
      .insert(companySourceLinks)
      .values({
        companyId: company.id,
        relation: "logo_asset",
        sourceDocumentId,
      })
      .onConflictDoNothing();

    if (options.refresh) {
      await db
        .delete(mediaAssets)
        .where(
          and(
            eq(mediaAssets.companyId, company.id),
            eq(mediaAssets.assetType, "logo"),
          ),
        );
    }

    await db.insert(mediaAssets).values({
      altText: `${company.name} logo`,
      assetType: "logo",
      companyId: company.id,
      sortOrder: 0,
      sourceDocumentId,
      updatedAt: new Date(),
      url: assetUrl,
    });

    return {
      company: company.slug,
      sourceType: logo.sourceType,
      status: "found",
      url: assetUrl,
    };
  } catch (error) {
    return {
      company: company.slug,
      reason: String(error),
      status: "failed",
    };
  }
}

function resolveDomain(company: CompanyLogoRow) {
  if (company.normalizedWebsiteDomain) {
    return company.normalizedWebsiteDomain.replace(/^www\./, "");
  }

  if (!company.websiteUrl) {
    return null;
  }

  try {
    return new URL(company.websiteUrl).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

async function discoverLogo(
  company: CompanyLogoRow,
  domain: string,
  options: CliOptions,
) {
  const candidates: LogoCandidate[] = [];
  const logoDevToken = process.env.LOGO_DEV_PUBLISHABLE_KEY;

  if (logoDevToken && options.storage === "remote") {
    candidates.push({
      discoveredVia: "logo.dev domain logo",
      score: 620,
      sourcePageUrl: null,
      sourceType: "logo_dev",
      url: `https://img.logo.dev/${encodeURIComponent(domain)}?token=${encodeURIComponent(
        logoDevToken,
      )}&size=128&retina=true&format=png&theme=dark&fallback=404`,
    });
  }

  const homepage = normalizeHomepage(company.websiteUrl, domain);

  if (homepage) {
    candidates.push(...(await discoverWebsiteCandidates(homepage)));
  }

  candidates.push({
    discoveredVia: "google favicon service",
    score: 100,
    sourcePageUrl: homepage,
    sourceType: "google_favicon",
    url: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      domain,
    )}&sz=128`,
  });
  candidates.push({
    discoveredVia: "favicon.im hosted favicon",
    score: 90,
    sourcePageUrl: homepage,
    sourceType: "favicon_im",
    url: `https://favicon.im/${encodeURIComponent(
      domain,
    )}?larger=true&throw-error-on-404=true`,
  });
  candidates.push({
    discoveredVia: "duckduckgo favicon service",
    score: 80,
    sourcePageUrl: homepage,
    sourceType: "duckduckgo_favicon",
    url: `https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`,
  });

  const sortedCandidates = candidates
    .filter(
      (candidate, index, all) =>
        all.findIndex((item) => item.url === candidate.url) === index,
    )
    .toSorted((a, b) => b.score - a.score);

  for (const candidate of sortedCandidates) {
    const validated = await validateLogoCandidate(candidate, options.storage);

    if (validated) {
      return validated;
    }
  }

  return null;
}

function normalizeHomepage(websiteUrl: string | null, domain: string) {
  const fallback = `https://${domain}`;

  if (!websiteUrl) {
    return fallback;
  }

  try {
    const url = new URL(websiteUrl);
    url.pathname = "/";
    url.search = "";
    url.hash = "";

    return url.toString();
  } catch {
    return fallback;
  }
}

async function discoverWebsiteCandidates(homepage: string) {
  const html = await fetchHomepage(homepage);

  if (!html) {
    return [];
  }

  const candidates: LogoCandidate[] = [];

  candidates.push(...extractJsonLdLogoCandidates(html, homepage));
  candidates.push(...extractLinkLogoCandidates(html, homepage));
  candidates.push(...extractMetaLogoCandidates(html, homepage));
  candidates.push(
    ...["/apple-touch-icon.png", "/favicon-512x512.png", "/favicon.ico"].map(
      (href, index) => ({
        discoveredVia: href,
        score: 330 - index * 10,
        sourcePageUrl: homepage,
        sourceType: "company_site" as const,
        url: resolveUrl(href, homepage),
      }),
    ),
  );

  return candidates.filter((candidate) => Boolean(candidate.url));
}

async function fetchHomepage(homepage: string) {
  try {
    const response = await fetch(homepage, {
      headers: {
        accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        "user-agent": USER_AGENT,
      },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.toLowerCase().includes("text/html")) {
      return null;
    }

    return response.text();
  } catch {
    return null;
  }
}

function extractJsonLdLogoCandidates(html: string, homepage: string) {
  const candidates: LogoCandidate[] = [];
  const scripts = html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );

  for (const script of scripts) {
    const content = decodeHtmlEntities(script[1]?.trim() ?? "");

    try {
      const json = JSON.parse(content) as unknown;
      const logos = findLogoUrls(json);

      for (const logoUrl of logos) {
        candidates.push({
          discoveredVia: "json-ld logo",
          score: 720,
          sourcePageUrl: homepage,
          sourceType: "company_site",
          url: resolveUrl(logoUrl, homepage),
        });
      }
    } catch {
      // Invalid JSON-LD is common on marketing sites; other logo sources can still win.
    }
  }

  return candidates;
}

function findLogoUrls(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap(findLogoUrls);
  }

  if (!isRecord(value)) {
    return [];
  }

  const logo = value.logo;
  const logoUrls: string[] = [];

  if (typeof logo === "string") {
    logoUrls.push(logo);
  } else if (isRecord(logo)) {
    if (typeof logo.url === "string") {
      logoUrls.push(logo.url);
    }
  }

  for (const child of Object.values(value)) {
    if (child && typeof child === "object") {
      logoUrls.push(...findLogoUrls(child));
    }
  }

  return logoUrls;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractLinkLogoCandidates(html: string, homepage: string) {
  const candidates: LogoCandidate[] = [];
  const links = html.matchAll(/<link\b[^>]*>/gi);

  for (const link of links) {
    const tag = link[0];
    const rel = getAttribute(tag, "rel")?.toLowerCase() ?? "";
    const href = getAttribute(tag, "href");

    if (!href || !rel.includes("icon")) {
      continue;
    }

    const sizes = parseIconSize(getAttribute(tag, "sizes"));
    const isApple = rel.includes("apple-touch-icon");
    const score = isApple ? 680 : 560 + Math.min(sizes, 256);

    candidates.push({
      discoveredVia: rel,
      score,
      sourcePageUrl: homepage,
      sourceType: "company_site",
      url: resolveUrl(href, homepage),
    });
  }

  return candidates;
}

function extractMetaLogoCandidates(html: string, homepage: string) {
  const candidates: LogoCandidate[] = [];
  const metas = html.matchAll(/<meta\b[^>]*>/gi);

  for (const meta of metas) {
    const tag = meta[0];
    const key = (
      getAttribute(tag, "property") ??
      getAttribute(tag, "name") ??
      ""
    ).toLowerCase();
    const content = getAttribute(tag, "content");

    if (!content) {
      continue;
    }

    if (key === "og:logo" || key === "twitter:image:src") {
      candidates.push({
        discoveredVia: key,
        score: key === "og:logo" ? 640 : 400,
        sourcePageUrl: homepage,
        sourceType: "company_site",
        url: resolveUrl(content, homepage),
      });
    }

    if (key === "og:image") {
      candidates.push({
        discoveredVia: key,
        score: 360,
        sourcePageUrl: homepage,
        sourceType: "company_site",
        url: resolveUrl(content, homepage),
      });
    }
  }

  return candidates;
}

function getAttribute(tag: string, name: string) {
  const match = new RegExp(
    `${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  ).exec(tag);

  return decodeHtmlEntities(match?.[1] ?? match?.[2] ?? match?.[3] ?? "");
}

function parseIconSize(sizes: string | null) {
  if (!sizes) {
    return 0;
  }

  const size = sizes
    .split(/\s+/)
    .map((item) => Number.parseInt(item.split("x")[0] ?? "", 10))
    .filter(Number.isFinite)
    .toSorted((a, b) => b - a)[0];

  return size ?? 0;
}

function resolveUrl(value: string, base: string) {
  if (value.trim().toLowerCase().startsWith("data:")) {
    return "";
  }

  try {
    return new URL(value, base).toString();
  } catch {
    return value;
  }
}

function decodeHtmlEntities(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&nbsp;", " ");
}

async function validateLogoCandidate(
  candidate: LogoCandidate,
  storage: StorageMode,
): Promise<ValidatedLogo | null> {
  try {
    const response = await fetch(candidate.url, {
      headers: {
        accept: "image/avif,image/webp,image/svg+xml,image/*,*/*;q=0.8",
        "user-agent": USER_AGENT,
      },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const contentType = normalizeContentType(
      response.headers.get("content-type"),
    );

    if (!isImageResponse(contentType, response.url)) {
      return null;
    }

    if (storage === "remote") {
      return {
        ...candidate,
        contentType,
        finalUrl: response.url,
      };
    }

    const bytes = new Uint8Array(await response.arrayBuffer());

    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
      return null;
    }

    return {
      ...candidate,
      bytes,
      contentType,
      finalUrl: response.url,
    };
  } catch {
    return null;
  }
}

function normalizeContentType(contentType: string | null) {
  return contentType?.split(";")[0]?.trim().toLowerCase() ?? null;
}

function isImageResponse(contentType: string | null, url: string) {
  if (contentType?.startsWith("image/")) {
    return true;
  }

  return /\.(avif|gif|ico|jpe?g|png|svg|webp)(\?|#|$)/i.test(url);
}

async function writePublicLogo(
  slug: string,
  logo: ValidatedLogo,
  publicDir: string,
) {
  if (!logo.bytes) {
    throw new Error("validated logo bytes were missing for public storage");
  }

  const extension = extensionForLogo(logo);
  const fileName = `${slug}.${extension}`;
  const targetPath = path.resolve(publicDir, fileName);

  await writeFile(targetPath, logo.bytes);

  return `/${path.relative("public", targetPath).split(path.sep).join("/")}`;
}

function extensionForLogo(logo: ValidatedLogo) {
  switch (logo.contentType) {
    case "image/avif":
      return "avif";
    case "image/gif":
      return "gif";
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/svg+xml":
      return "svg";
    case "image/webp":
      return "webp";
    case "image/vnd.microsoft.icon":
    case "image/x-icon":
      return "ico";
    default:
      return path.extname(new URL(logo.finalUrl).pathname).slice(1) || "png";
  }
}

async function upsertLogoSource(company: CompanyLogoRow, logo: ValidatedLogo) {
  const metadata = {
    contentType: logo.contentType,
    discoveredVia: logo.discoveredVia,
    finalUrl: logo.finalUrl,
    sourcePageUrl: logo.sourcePageUrl,
    sourceType: logo.sourceType,
  };
  const [sourceDocument] = await getDb()
    .insert(sourceDocuments)
    .values({
      metadata,
      publisher:
        logo.sourceType === "company_site"
          ? company.name
          : logo.sourceType === "logo_dev"
            ? "Logo.dev"
            : logo.sourceType === "favicon_im"
              ? "Favicon.im"
              : logo.sourceType === "duckduckgo_favicon"
                ? "DuckDuckGo Favicon"
                : "Google Favicon",
      rawHash: hashValue(`logo:${logo.finalUrl}`),
      sourceType: logo.sourceType === "company_site" ? "company_site" : "other",
      title: `${company.name} logo`,
      updatedAt: new Date(),
      url: logo.finalUrl,
    })
    .onConflictDoUpdate({
      target: sourceDocuments.rawHash,
      set: {
        metadata,
        retrievedAt: new Date(),
        updatedAt: new Date(),
        url: logo.finalUrl,
      },
    })
    .returning({ id: sourceDocuments.id });

  if (!sourceDocument) {
    throw new Error("unable to upsert logo source document");
  }

  return sourceDocument.id;
}

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getDbPool().end();
  });
