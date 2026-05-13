import { createHash } from "node:crypto";
import "dotenv/config";
import { inArray, sql } from "drizzle-orm";
import builderDayResourcesJson from "../data/seed/builder-day-resources.json";
import type { CuratedResource } from "@/features/startup-map/resource-taxonomy";
import { getDb, getDbPool } from "@/server/db/client";
import {
  ecosystemResourceFacets,
  ecosystemResourceMatchTags,
  ecosystemResources,
  resourceFacets,
  seedImportBatches,
  seedImportRows,
  sourceDocuments,
  type ResourceFacetType,
  type ResourceMatchDimension,
} from "@/server/db/schema";
import { hashJson } from "./seed-map-csv/normalize";

const builderDayResources = builderDayResourcesJson as CuratedResource[];
const SOURCE_FILE_NAME = "builder-day-resources.json";
const SOURCE_LABEL = "Builder Day resource list";
const ORIGINAL_SOURCE_FILE_NAME = "Resources List - Builder Day - Sheet1.pdf";

type ResourceFacetInput = {
  facetType: ResourceFacetType;
  label: string;
};

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resourceExternalId(resource: CuratedResource) {
  return resource.id.replace(/^builder-day-/, "");
}

function resourceSlug(resource: CuratedResource) {
  const baseSlug = slugify(resource.title) || "resource";

  return `${baseSlug}-${resourceExternalId(resource)}`;
}

function sourceHash(resources: CuratedResource[]) {
  return createHash("sha256").update(JSON.stringify(resources)).digest("hex");
}

function resourceValues(sourceDocumentId: string) {
  const now = new Date();

  return builderDayResources.map((resource) => ({
    slug: resourceSlug(resource),
    externalId: resourceExternalId(resource),
    title: resource.title,
    summary: resource.summary,
    category: resource.category,
    websiteUrl: resource.url,
    contactEmail: resource.email,
    sourceDocumentId,
    sourceLabel: SOURCE_LABEL,
    trustLabel: resource.trustLabel,
    nextStep: resource.nextStep,
    verificationStatus: "state_reviewed" as const,
    isPublic: true,
    lastConfirmedAt: now,
    metadata: {
      sourceResourceId: resource.id,
      originalSourceLabel: resource.sourceLabel,
      tags: resource.tags,
    },
    updatedAt: now,
  }));
}

function facetKey(facet: ResourceFacetInput) {
  return `${facet.facetType}:${slugify(facet.label)}`;
}

function facetInputs(resource: CuratedResource): ResourceFacetInput[] {
  return [
    ...resource.audience.map((label) => ({
      facetType: "audience" as const,
      label,
    })),
    ...resource.industries.map((label) => ({
      facetType: "industry" as const,
      label,
    })),
    ...resource.locations.map((label) => ({
      facetType: "location" as const,
      label,
    })),
    ...resource.topics.map((label) => ({
      facetType: "topic" as const,
      label,
    })),
  ];
}

function uniqueFacetValues() {
  const byKey = new Map<string, ResourceFacetInput>();

  for (const resource of builderDayResources) {
    for (const facet of facetInputs(resource)) {
      byKey.set(facetKey(facet), facet);
    }
  }

  return [...byKey.values()]
    .toSorted(
      (a, b) =>
        a.facetType.localeCompare(b.facetType) ||
        a.label.localeCompare(b.label),
    )
    .map((facet, index) => ({
      facetType: facet.facetType,
      slug: slugify(facet.label),
      label: facet.label,
      sortOrder: index,
      updatedAt: new Date(),
    }));
}

function resourceFacetLinkValues(
  resourceIdsByExternalId: Map<string, string>,
  facetIdsByKey: Map<string, string>,
) {
  const values: (typeof ecosystemResourceFacets.$inferInsert)[] = [];

  for (const resource of builderDayResources) {
    const resourceId = resourceIdsByExternalId.get(
      resourceExternalId(resource),
    );

    if (!resourceId) {
      continue;
    }

    for (const facet of facetInputs(resource)) {
      const facetId = facetIdsByKey.get(facetKey(facet));

      if (!facetId) {
        continue;
      }

      values.push({ resourceId, facetId });
    }
  }

  return values;
}

function resourceMatchTagValues(resourceIdsByExternalId: Map<string, string>) {
  const values: (typeof ecosystemResourceMatchTags.$inferInsert)[] = [];
  const dimensions = [
    "context",
    "intent",
    "location",
    "sector",
    "stage",
  ] as const satisfies readonly ResourceMatchDimension[];

  for (const resource of builderDayResources) {
    const resourceId = resourceIdsByExternalId.get(
      resourceExternalId(resource),
    );

    if (!resourceId) {
      continue;
    }

    for (const dimension of dimensions) {
      for (const slug of resource.tags[dimension]) {
        values.push({ resourceId, dimension, slug });
      }
    }
  }

  return values;
}

function seedRowValues(
  batchId: string,
  resourceIdsByExternalId: Map<string, string>,
) {
  return builderDayResources.map((resource, index) => {
    const externalId = resourceExternalId(resource);

    return {
      batchId,
      rowNumber: index + 1,
      resourceId: resourceIdsByExternalId.get(externalId) ?? null,
      rawRow: {
        id: externalId,
        title: resource.title,
        description: resource.summary,
        communities: resource.audience.join("|"),
        industries: resource.industries.join("|"),
        locations: resource.locations.join("|"),
        topics: resource.topics.join("|"),
        link: resource.url,
        email: resource.email,
      },
      normalizedRow: resource,
      rowHash: hashJson(resource),
    };
  });
}

async function main() {
  const db = getDb();
  const fileHash = sourceHash(builderDayResources);

  const result = await db.transaction(async (tx) => {
    const [sourceDocument] = await tx
      .insert(sourceDocuments)
      .values({
        sourceType: "other",
        title: SOURCE_FILE_NAME,
        publisher: "Startup State Builder Day",
        rawHash: fileHash,
        metadata: {
          resourceCount: builderDayResources.length,
          originalSourceFileName: ORIGINAL_SOURCE_FILE_NAME,
          sourceKind: "builder_day_structured_resource_seed",
        },
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: sourceDocuments.rawHash,
        set: {
          retrievedAt: new Date(),
          metadata: {
            resourceCount: builderDayResources.length,
            originalSourceFileName: ORIGINAL_SOURCE_FILE_NAME,
            sourceKind: "builder_day_structured_resource_seed",
          },
          updatedAt: new Date(),
        },
      })
      .returning({ id: sourceDocuments.id });

    if (!sourceDocument) {
      throw new Error("Unable to create or load resource source document.");
    }

    const [batch] = await tx
      .insert(seedImportBatches)
      .values({
        sourceDocumentId: sourceDocument.id,
        sourceFileName: SOURCE_FILE_NAME,
        sourceFileHash: fileHash,
        rowCount: builderDayResources.length,
        metadata: {
          resourceCount: builderDayResources.length,
          originalSourceFileName: ORIGINAL_SOURCE_FILE_NAME,
          sourceKind: "builder_day_structured_resource_seed",
        },
      })
      .onConflictDoUpdate({
        target: seedImportBatches.sourceFileHash,
        set: {
          sourceDocumentId: sourceDocument.id,
          rowCount: builderDayResources.length,
          metadata: {
            resourceCount: builderDayResources.length,
            originalSourceFileName: ORIGINAL_SOURCE_FILE_NAME,
            sourceKind: "builder_day_structured_resource_seed",
          },
        },
      })
      .returning({ id: seedImportBatches.id });

    if (!batch) {
      throw new Error("Unable to create or load resource seed import batch.");
    }

    const persistedResources = await tx
      .insert(ecosystemResources)
      .values(resourceValues(sourceDocument.id))
      .onConflictDoUpdate({
        target: [
          ecosystemResources.sourceDocumentId,
          ecosystemResources.externalId,
        ],
        set: {
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          summary: sql`excluded.summary`,
          category: sql`excluded.category`,
          websiteUrl: sql`excluded.website_url`,
          contactEmail: sql`excluded.contact_email`,
          sourceLabel: sql`excluded.source_label`,
          trustLabel: sql`excluded.trust_label`,
          nextStep: sql`excluded.next_step`,
          verificationStatus: sql`excluded.verification_status`,
          isPublic: sql`excluded.is_public`,
          lastConfirmedAt: sql`excluded.last_confirmed_at`,
          metadata: sql`excluded.metadata`,
          updatedAt: new Date(),
        },
      })
      .returning({
        externalId: ecosystemResources.externalId,
        id: ecosystemResources.id,
      });
    const resourceIdsByExternalId = new Map(
      persistedResources.flatMap((resource) =>
        resource.externalId ? [[resource.externalId, resource.id]] : [],
      ),
    );

    const persistedFacets = await tx
      .insert(resourceFacets)
      .values(uniqueFacetValues())
      .onConflictDoUpdate({
        target: [resourceFacets.facetType, resourceFacets.slug],
        set: {
          label: sql`excluded.label`,
          sortOrder: sql`excluded.sort_order`,
          updatedAt: new Date(),
        },
      })
      .returning({
        facetType: resourceFacets.facetType,
        id: resourceFacets.id,
        label: resourceFacets.label,
        slug: resourceFacets.slug,
      });
    const facetIdsByKey = new Map(
      persistedFacets.map((facet) => [
        `${facet.facetType}:${facet.slug}`,
        facet.id,
      ]),
    );
    const resourceIds = [...resourceIdsByExternalId.values()];

    if (resourceIds.length > 0) {
      await tx
        .delete(ecosystemResourceFacets)
        .where(inArray(ecosystemResourceFacets.resourceId, resourceIds));
      await tx
        .delete(ecosystemResourceMatchTags)
        .where(inArray(ecosystemResourceMatchTags.resourceId, resourceIds));
    }

    const resourceFacetLinks = resourceFacetLinkValues(
      resourceIdsByExternalId,
      facetIdsByKey,
    );

    if (resourceFacetLinks.length > 0) {
      await tx
        .insert(ecosystemResourceFacets)
        .values(resourceFacetLinks)
        .onConflictDoNothing();
    }

    const resourceMatchTags = resourceMatchTagValues(resourceIdsByExternalId);

    if (resourceMatchTags.length > 0) {
      await tx
        .insert(ecosystemResourceMatchTags)
        .values(resourceMatchTags)
        .onConflictDoNothing();
    }

    await tx
      .insert(seedImportRows)
      .values(seedRowValues(batch.id, resourceIdsByExternalId))
      .onConflictDoUpdate({
        target: [seedImportRows.batchId, seedImportRows.rowNumber],
        set: {
          resourceId: sql`excluded.resource_id`,
          rawRow: sql`excluded.raw_row`,
          normalizedRow: sql`excluded.normalized_row`,
          rowHash: sql`excluded.row_hash`,
        },
      });

    return {
      importedResources: persistedResources.length,
      linkedFacets: resourceFacetLinks.length,
      matchTags: resourceMatchTags.length,
      sourceFileName: SOURCE_FILE_NAME,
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
