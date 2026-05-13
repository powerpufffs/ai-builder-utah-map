import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import "dotenv/config";
import { sql } from "drizzle-orm";
import { getDb, getDbPool } from "@/server/db/client";
import {
  companies,
  companyLocations,
  companySectors,
  companySourceLinks,
  sectors,
  seedImportBatches,
  seedImportRows,
  sourceDocuments,
  stages,
} from "@/server/db/schema";
import {
  hashJson,
  type MergedSeedCompany,
  parseSeedCsv,
  sectorSortOrder,
  stageSortOrder,
} from "./seed-map-csv/normalize";

const DEFAULT_CSV_PATH = "data/seed/map-data-builder-day.csv";

function uniqueStageValues(rows: MergedSeedCompany[]) {
  const bySlug = new Map<string, typeof stages.$inferInsert>();
  const now = new Date();

  for (const row of rows) {
    if (!row.stageSlug || !row.stageName) {
      continue;
    }

    bySlug.set(row.stageSlug, {
      slug: row.stageSlug,
      name: row.stageName,
      sortOrder: stageSortOrder.get(row.stageSlug) ?? 999,
      updatedAt: now,
    });
  }

  return [...bySlug.values()];
}

function uniqueSectorValues(rows: MergedSeedCompany[]) {
  const bySlug = new Map<string, typeof sectors.$inferInsert>();
  const now = new Date();

  for (const row of rows) {
    if (!row.sectorSlug || !row.sectorName) {
      continue;
    }

    bySlug.set(row.sectorSlug, {
      slug: row.sectorSlug,
      name: row.sectorName,
      sortOrder: sectorSortOrder.get(row.sectorSlug) ?? 999,
      updatedAt: now,
    });
  }

  return [...bySlug.values()];
}

function companyValues(
  rows: MergedSeedCompany[],
  stageIdsBySlug: Map<string, string>,
) {
  const now = new Date();

  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    normalizedWebsiteDomain: row.normalizedWebsiteDomain,
    websiteUrl: row.websiteUrl,
    linkedinUrl: row.linkedinUrl,
    description: row.description,
    stageId: row.stageSlug ? (stageIdsBySlug.get(row.stageSlug) ?? null) : null,
    employeeBand: row.employeeBand,
    employeeCountMin: row.employeeCountMin,
    employeeCountMax: row.employeeCountMax,
    yearFounded: row.yearFounded,
    lastConfirmedAt: now,
    verificationStatus: "unverified" as const,
    updatedAt: now,
  }));
}

function companySectorValues(
  rows: MergedSeedCompany[],
  companyIdsBySlug: Map<string, string>,
  sectorIdsBySlug: Map<string, string>,
) {
  const values: (typeof companySectors.$inferInsert)[] = [];

  for (const row of rows) {
    const companyId = companyIdsBySlug.get(row.slug);
    const sectorId = row.sectorSlug
      ? sectorIdsBySlug.get(row.sectorSlug)
      : undefined;

    if (!companyId || !sectorId) {
      continue;
    }

    values.push({
      companyId,
      sectorId,
      isPrimary: true,
    });
  }

  return values;
}

function companySourceLinkValues(
  rows: MergedSeedCompany[],
  companyIdsBySlug: Map<string, string>,
  sourceDocumentId: string,
) {
  const values: (typeof companySourceLinks.$inferInsert)[] = [];

  for (const row of rows) {
    const companyId = companyIdsBySlug.get(row.slug);

    if (!companyId) {
      continue;
    }

    values.push({
      companyId,
      sourceDocumentId,
      relation: "profile_seed",
    });
  }

  return values;
}

function locationValues(
  rows: MergedSeedCompany[],
  companyIdsBySlug: Map<string, string>,
  sourceDocumentId: string,
) {
  const now = new Date();
  const values: (typeof companyLocations.$inferInsert)[] = [];

  for (const row of rows) {
    const companyId = companyIdsBySlug.get(row.slug);

    if (!companyId || !row.fullAddress) {
      continue;
    }

    values.push({
      companyId,
      label: "Seed headquarters",
      fullAddress: row.fullAddress,
      addressLine1: row.addressLine1,
      city: row.city,
      county: row.county,
      state: row.state,
      postalCode: row.postalCode,
      isHeadquarters: true,
      sourceDocumentId,
      updatedAt: now,
    });
  }

  return values;
}

function seedRowValues(
  rows: MergedSeedCompany[],
  companyIdsBySlug: Map<string, string>,
  batchId: string,
) {
  return rows.flatMap((row) => {
    const companyId = companyIdsBySlug.get(row.slug) ?? null;

    return row.sourceRows.map((sourceRow) => ({
      batchId,
      rowNumber: sourceRow.rowNumber,
      companyId,
      rawRow: sourceRow.raw,
      normalizedRow: sourceRow,
      rowHash: hashJson(sourceRow.raw),
    }));
  });
}

async function main() {
  const db = getDb();
  const csvPath =
    process.argv[2] ?? process.env.SEED_CSV_PATH ?? DEFAULT_CSV_PATH;
  const absolutePath = path.resolve(csvPath);
  const csvText = await readFile(absolutePath, "utf8");
  const fileHash = createHash("sha256").update(csvText).digest("hex");
  const { parsedRows, normalizedRows, mergedRows } = parseSeedCsv(csvText);

  const result = await db.transaction(async (tx) => {
    const [sourceDocument] = await tx
      .insert(sourceDocuments)
      .values({
        sourceType: "seed_csv",
        title: "Map Data for Builder Day - Sheet1.csv",
        publisher: "Startup State Builder Day",
        rawHash: fileHash,
        metadata: {
          absolutePath,
          originalRows: parsedRows.length,
          usableRows: normalizedRows.length,
          mergedCompanies: mergedRows.length,
        },
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: sourceDocuments.rawHash,
        set: {
          retrievedAt: new Date(),
          metadata: {
            absolutePath,
            originalRows: parsedRows.length,
            usableRows: normalizedRows.length,
            mergedCompanies: mergedRows.length,
          },
          updatedAt: new Date(),
        },
      })
      .returning({ id: sourceDocuments.id });

    if (!sourceDocument) {
      throw new Error("Unable to create or load source document.");
    }

    const [batch] = await tx
      .insert(seedImportBatches)
      .values({
        sourceDocumentId: sourceDocument.id,
        sourceFileName: path.basename(absolutePath),
        sourceFileHash: fileHash,
        rowCount: normalizedRows.length,
        metadata: {
          mergedCompanies: mergedRows.length,
        },
      })
      .onConflictDoUpdate({
        target: seedImportBatches.sourceFileHash,
        set: {
          sourceDocumentId: sourceDocument.id,
          rowCount: normalizedRows.length,
          metadata: {
            mergedCompanies: mergedRows.length,
          },
        },
      })
      .returning({ id: seedImportBatches.id });

    if (!batch) {
      throw new Error("Unable to create or load seed import batch.");
    }

    const persistedStages = await tx
      .insert(stages)
      .values(uniqueStageValues(mergedRows))
      .onConflictDoUpdate({
        target: stages.slug,
        set: {
          name: sql`excluded.name`,
          sortOrder: sql`excluded.sort_order`,
          updatedAt: new Date(),
        },
      })
      .returning({ id: stages.id, slug: stages.slug });
    const stageIdsBySlug = new Map(
      persistedStages.map((stage) => [stage.slug, stage.id]),
    );

    const persistedSectors = await tx
      .insert(sectors)
      .values(uniqueSectorValues(mergedRows))
      .onConflictDoUpdate({
        target: sectors.slug,
        set: {
          name: sql`excluded.name`,
          sortOrder: sql`excluded.sort_order`,
          updatedAt: new Date(),
        },
      })
      .returning({ id: sectors.id, slug: sectors.slug });
    const sectorIdsBySlug = new Map(
      persistedSectors.map((sector) => [sector.slug, sector.id]),
    );

    const persistedCompanies = await tx
      .insert(companies)
      .values(companyValues(mergedRows, stageIdsBySlug))
      .onConflictDoUpdate({
        target: companies.slug,
        set: {
          name: sql`excluded.name`,
          normalizedWebsiteDomain: sql`excluded.normalized_website_domain`,
          websiteUrl: sql`excluded.website_url`,
          linkedinUrl: sql`excluded.linkedin_url`,
          description: sql`excluded.description`,
          stageId: sql`excluded.stage_id`,
          employeeBand: sql`excluded.employee_band`,
          employeeCountMin: sql`excluded.employee_count_min`,
          employeeCountMax: sql`excluded.employee_count_max`,
          yearFounded: sql`excluded.year_founded`,
          lastConfirmedAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning({ id: companies.id, slug: companies.slug });
    const companyIdsBySlug = new Map(
      persistedCompanies.map((company) => [company.slug, company.id]),
    );

    await tx
      .insert(companySectors)
      .values(
        companySectorValues(mergedRows, companyIdsBySlug, sectorIdsBySlug),
      )
      .onConflictDoUpdate({
        target: [companySectors.companyId, companySectors.sectorId],
        set: { isPrimary: true },
      });

    await tx
      .insert(companySourceLinks)
      .values(
        companySourceLinkValues(
          mergedRows,
          companyIdsBySlug,
          sourceDocument.id,
        ),
      )
      .onConflictDoNothing();

    await tx
      .insert(companyLocations)
      .values(locationValues(mergedRows, companyIdsBySlug, sourceDocument.id))
      .onConflictDoUpdate({
        target: [companyLocations.companyId, companyLocations.fullAddress],
        set: {
          addressLine1: sql`excluded.address_line_1`,
          city: sql`excluded.city`,
          county: sql`excluded.county`,
          state: sql`excluded.state`,
          postalCode: sql`excluded.postal_code`,
          isHeadquarters: true,
          sourceDocumentId: sourceDocument.id,
          updatedAt: new Date(),
        },
      });

    await tx
      .insert(seedImportRows)
      .values(seedRowValues(mergedRows, companyIdsBySlug, batch.id))
      .onConflictDoUpdate({
        target: [seedImportRows.batchId, seedImportRows.rowNumber],
        set: {
          companyId: sql`excluded.company_id`,
          rawRow: sql`excluded.raw_row`,
          normalizedRow: sql`excluded.normalized_row`,
          rowHash: sql`excluded.row_hash`,
        },
      });

    return {
      companyCount: persistedCompanies.length,
      originalRows: parsedRows.length,
      usableRows: normalizedRows.length,
      mergedCompanies: mergedRows.length,
    };
  });

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getDbPool().end();
  });
