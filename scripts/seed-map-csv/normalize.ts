import { createHash } from "node:crypto";
import { parse } from "csv-parse/sync";
import { z } from "zod";

const rawCsvRowsSchema = z.array(z.record(z.string(), z.string().optional()));

export type RawCsvRow = Record<string, string | undefined>;

export type NormalizedSeedRow = {
  rowNumber: number;
  raw: Record<string, string>;
  displayType: string | null;
  name: string;
  slug: string;
  description: string | null;
  websiteUrl: string | null;
  normalizedWebsiteDomain: string | null;
  linkedinUrl: string | null;
  stageName: string | null;
  stageSlug: string | null;
  employeeBand: string | null;
  employeeCountMin: number | null;
  employeeCountMax: number | null;
  yearFounded: number | null;
  sectorName: string | null;
  sectorSlug: string | null;
  fullAddress: string | null;
  addressLine1: string | null;
  city: string | null;
  county: string | null;
  state: string;
  postalCode: string | null;
};

export type MergedSeedCompany = NormalizedSeedRow & {
  sourceRows: NormalizedSeedRow[];
};

export const stageSortOrder = new Map([
  ["bootstrapped", 0],
  ["pre-seed", 10],
  ["seed", 20],
  ["series-a", 30],
  ["series-b", 40],
  ["series-c", 50],
  ["series-d-plus", 60],
]);

export const sectorSortOrder = new Map([
  ["b2b-software", 10],
  ["consumer", 20],
  ["fintech", 30],
  ["bio-medical-tech", 40],
  ["security", 50],
  ["energy", 60],
  ["marketplaces", 70],
]);

const cityCounty = new Map(
  Object.entries({
    Alpine: "Utah",
    "American Fork": "Utah",
    Bluffdale: "Salt Lake",
    "Cottonwood Heights": "Salt Lake",
    Draper: "Salt Lake",
    "Fruit Heights": "Davis",
    "Heber City": "Wasatch",
    Herriman: "Salt Lake",
    Highland: "Utah",
    Kaysville: "Davis",
    Layton: "Davis",
    Lehi: "Utah",
    Lindon: "Utah",
    Midvale: "Salt Lake",
    Murray: "Salt Lake",
    Ogden: "Weber",
    Orem: "Utah",
    "Park City": "Summit",
    "Pleasant Grove": "Utah",
    Provo: "Utah",
    Sandy: "Salt Lake",
    "Salt Lake City": "Salt Lake",
    "Saratoga Springs": "Utah",
    "South Jordan": "Salt Lake",
    "St. George": "Washington",
    "West Jordan": "Salt Lake",
    "West Valley City": "Salt Lake",
  }),
);

export function hashJson(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function clean(value: string | undefined) {
  const trimmed = value?.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed : null;
}

function cleanRawRow(row: RawCsvRow) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key.trim(), clean(value) ?? ""]),
  );
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeUrl(value: string | null) {
  if (!value) {
    return null;
  }

  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  try {
    const url = new URL(withProtocol);
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return withProtocol;
  }
}

function domainFromUrl(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function employeeRange(value: string | null) {
  if (!value) {
    return { min: null, max: null };
  }

  const normalized = value.toUpperCase().replace(/\s/g, "");
  const ranges: Record<string, { min: number; max: number }> = {
    "2-10": { min: 2, max: 10 },
    "11-50": { min: 11, max: 50 },
    "51-200": { min: 51, max: 200 },
    "201-500": { min: 201, max: 500 },
    "501-1K": { min: 501, max: 1000 },
    "1K-5K": { min: 1000, max: 5000 },
  };

  return ranges[normalized] ?? { min: null, max: null };
}

function parseYearFounded(value: string | null) {
  if (!value) {
    return null;
  }

  const match = value.match(/\b(18|19|20)\d{2}\b/);

  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[0], 10);
  const currentYear = new Date().getFullYear();

  return year >= 1800 && year <= currentYear ? year : null;
}

function normalizeStage(value: string | null) {
  if (!value) {
    return { name: null, slug: null };
  }

  const name = value.replace(/\s+/g, " ").trim();
  const slug =
    name.toLowerCase() === "series d+" ? "series-d-plus" : slugify(name);

  return { name, slug };
}

function normalizeSector(value: string | null) {
  if (!value) {
    return { name: null, slug: null };
  }

  const name = value.replace(/\s+/g, " ").trim();
  const slug = name.toLowerCase() === "fintech" ? "fintech" : slugify(name);

  return { name, slug };
}

function parseAddress(value: string | null) {
  if (!value) {
    return {
      addressLine1: null,
      city: null,
      county: null,
      postalCode: null,
      state: "UT",
    };
  }

  const postalCodeMatches = [...value.matchAll(/\b\d{5}(?:-\d{4})?\b/g)].map(
    (match) => match[0],
  );
  const postalCode =
    postalCodeMatches.findLast((candidate) => candidate.startsWith("84")) ??
    postalCodeMatches.at(-1) ??
    null;
  const city = [...cityCounty.keys()]
    .toSorted((a, b) => b.length - a.length)
    .find((candidate) =>
      new RegExp(`\\b${candidate.replace(".", "\\.")}\\b`, "i").test(value),
    );

  const addressLine1 = city
    ? value
        .slice(0, value.toLowerCase().indexOf(city.toLowerCase()))
        .replace(/[,\s]+$/g, "")
        .trim() || null
    : value.split(",")[0]?.trim() || null;

  return {
    addressLine1,
    city: city ?? null,
    county: city ? (cityCounty.get(city) ?? null) : null,
    postalCode,
    state: "UT",
  };
}

function normalizeRow(
  row: RawCsvRow,
  rowNumber: number,
): NormalizedSeedRow | null {
  const raw = cleanRawRow(row);
  const name = clean(raw["Startup Name"]);

  if (!name) {
    return null;
  }

  const websiteUrl = normalizeUrl(clean(raw.Website));
  const normalizedWebsiteDomain = domainFromUrl(websiteUrl);
  const linkedinUrl = normalizeUrl(
    clean(raw["LinkedIn Link (map it to Links to get the logo)"]),
  );
  const stage = normalizeStage(clean(raw.Stage));
  const sector = normalizeSector(clean(raw.Section));
  const employeeBand = clean(raw["# of Employees"]);
  const employees = employeeRange(employeeBand);
  const yearFounded = parseYearFounded(clean(raw["Year Founded"]));
  const fullAddress = clean(raw["Full Address"]);
  const address = parseAddress(fullAddress);
  const baseSlug = slugify(name);
  const domainSlug = normalizedWebsiteDomain
    ? slugify(normalizedWebsiteDomain.replace(/\.[a-z]+$/i, ""))
    : null;

  return {
    rowNumber,
    raw,
    displayType: clean(raw["Display Type"]),
    name,
    slug:
      domainSlug && domainSlug !== baseSlug
        ? `${baseSlug}-${domainSlug}`
        : baseSlug,
    description: clean(raw["Description of startup"]),
    websiteUrl,
    normalizedWebsiteDomain,
    linkedinUrl,
    stageName: stage.name,
    stageSlug: stage.slug,
    employeeBand,
    employeeCountMin: employees.min,
    employeeCountMax: employees.max,
    yearFounded,
    sectorName: sector.name,
    sectorSlug: sector.slug,
    fullAddress,
    ...address,
  };
}

function preferLonger(current: string | null, next: string | null) {
  if (!next) {
    return current;
  }

  if (!current || next.length > current.length) {
    return next;
  }

  return current;
}

function mergeRows(rows: NormalizedSeedRow[]) {
  const byKey = new Map<string, MergedSeedCompany>();

  for (const row of rows) {
    const key =
      row.normalizedWebsiteDomain ??
      `${row.name.toLowerCase()}::${row.city ?? ""}`;
    const existing = byKey.get(key);

    if (!existing) {
      byKey.set(key, { ...row, sourceRows: [row] });
      continue;
    }

    existing.description = preferLonger(existing.description, row.description);
    existing.fullAddress = preferLonger(existing.fullAddress, row.fullAddress);
    existing.addressLine1 = preferLonger(
      existing.addressLine1,
      row.addressLine1,
    );
    existing.linkedinUrl = existing.linkedinUrl ?? row.linkedinUrl;
    existing.websiteUrl = existing.websiteUrl ?? row.websiteUrl;
    existing.stageName = row.stageName ?? existing.stageName;
    existing.stageSlug = row.stageSlug ?? existing.stageSlug;
    existing.employeeBand = row.employeeBand ?? existing.employeeBand;
    existing.employeeCountMin =
      row.employeeCountMin ?? existing.employeeCountMin;
    existing.employeeCountMax =
      row.employeeCountMax ?? existing.employeeCountMax;
    existing.yearFounded = row.yearFounded ?? existing.yearFounded;
    existing.sectorName = row.sectorName ?? existing.sectorName;
    existing.sectorSlug = row.sectorSlug ?? existing.sectorSlug;
    existing.city = row.city ?? existing.city;
    existing.county = row.county ?? existing.county;
    existing.postalCode = row.postalCode ?? existing.postalCode;
    existing.sourceRows.push(row);
  }

  const mergedRows: MergedSeedCompany[] = [];
  const slugCounts = new Map<string, number>();

  for (const row of byKey.values()) {
    const count = slugCounts.get(row.slug) ?? 0;
    slugCounts.set(row.slug, count + 1);

    if (count === 0) {
      mergedRows.push(row);
      continue;
    }

    const suffix = row.normalizedWebsiteDomain
      ? slugify(row.normalizedWebsiteDomain)
      : String(count + 1);
    mergedRows.push({ ...row, slug: `${row.slug}-${suffix}` });
  }

  return mergedRows;
}

export function parseSeedCsv(csvText: string) {
  const parsed: unknown = parse(csvText, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
  });
  const parsedRows = rawCsvRowsSchema.parse(parsed);
  const normalizedRows = parsedRows
    .map((row, index) => normalizeRow(row, index + 2))
    .filter((row): row is NormalizedSeedRow => Boolean(row));

  return {
    mergedRows: mergeRows(normalizedRows),
    normalizedRows,
    parsedRows,
  };
}
