import { z } from "zod";

const startupMapFacetSchema = z.object({
  count: z.number(),
  label: z.string(),
  slug: z.string(),
});

const resourceSelectionSchema = z.object({
  context: z.array(z.string()),
  intent: z.array(z.string()),
  location: z.array(z.string()),
  sector: z.array(z.string()),
  stage: z.array(z.string()),
});

const curatedResourceSchema = z.object({
  audience: z.array(z.string()),
  category: z.string(),
  email: z.string().nullable(),
  id: z.string(),
  industries: z.array(z.string()),
  locations: z.array(z.string()),
  nextStep: z.string(),
  sourceLabel: z.string(),
  summary: z.string(),
  tags: resourceSelectionSchema,
  title: z.string(),
  topics: z.array(z.string()),
  trustLabel: z.string(),
  url: z.string().nullable(),
});

const startupProfileCompletenessItemSchema = z.object({
  key: z.string(),
  label: z.string(),
  weight: z.number(),
});

const startupProfileCompletenessSchema = z.object({
  completedWeight: z.number(),
  level: z.enum(["seed", "needs_update", "strong", "investor_ready"]),
  missing: z.array(startupProfileCompletenessItemSchema),
  nextAction: z.string(),
  score: z.number(),
  stale: z.array(startupProfileCompletenessItemSchema),
  totalWeight: z.number(),
});

const startupMapPictureSchema = z.object({
  altText: z.string().nullable(),
  byteSize: z.number(),
  caption: z.string().nullable(),
  contentType: z.string(),
  id: z.string(),
  imageUrl: z.string(),
  sortOrder: z.number(),
  uploadedAt: z.string(),
  verificationStatus: z.string(),
});

const startupMapCompanySchema = z.object({
  claimedAt: z.string().nullable(),
  city: z.string().nullable(),
  coordinatePrecision: z.enum(["address", "city", "county", "state"]),
  county: z.string().nullable(),
  description: z.string().nullable(),
  employeeBand: z.string().nullable(),
  employeeCountMax: z.number().nullable(),
  employeeCountMin: z.number().nullable(),
  fundraisingDesiredRound: z.string().nullable(),
  fundraisingExpiresAt: z.string().nullable(),
  fundraisingStatus: z.string(),
  fundraisingUpdatedAt: z.string().nullable(),
  fundraisingUrl: z.string().nullable(),
  fundingTotalUsd: z.number().nullable(),
  fullAddress: z.string().nullable(),
  hiringExpiresAt: z.string().nullable(),
  hiringPageUrl: z.string().nullable(),
  hiringStatus: z.string(),
  hiringVerifiedAt: z.string().nullable(),
  id: z.string(),
  lastConfirmedAt: z.string().nullable(),
  latitude: z.number(),
  lifecycleStatus: z.string(),
  linkedinUrl: z.string().nullable(),
  logoUrl: z.string().nullable(),
  longitude: z.number(),
  name: z.string(),
  pictures: z.array(startupMapPictureSchema),
  profileCompleteness: startupProfileCompletenessSchema,
  revenueUsd: z.number().nullable(),
  sectors: z.array(
    z.object({
      name: z.string(),
      slug: z.string(),
    }),
  ),
  slug: z.string(),
  stage: z
    .object({
      name: z.string(),
      slug: z.string(),
    })
    .nullable(),
  state: z.string(),
  verificationStatus: z.string(),
  websiteUrl: z.string().nullable(),
  yearFounded: z.number().nullable(),
});

const startupTimelineEventSchema = z.object({
  amountUsd: z.number().nullable(),
  companyId: z.string(),
  companyName: z.string(),
  companySlug: z.string(),
  confidenceScore: z.number(),
  eventDate: z.string().nullable(),
  eventType: z.enum([
    "founded",
    "incorporated",
    "funding",
    "valuation",
    "product_launch",
    "acquisition",
    "ipo",
    "shutdown",
    "relocation",
    "expansion",
    "hiring_update",
    "award",
    "patent",
    "other",
  ]),
  id: z.string(),
  sourceKind: z.enum(["company_event", "profile_field"]),
  sourceLabel: z.string(),
  sources: z.array(
    z.object({
      confidenceScore: z.number(),
      id: z.string(),
      publishedAt: z.string().nullable(),
      publisher: z.string().nullable(),
      quote: z.string().nullable(),
      title: z.string().nullable(),
      url: z.string().nullable(),
    }),
  ),
  summary: z.string().nullable(),
  title: z.string(),
  verificationStatus: z.string(),
  year: z.number().nullable(),
});

const startupTimelineYearBucketSchema = z.object({
  closureCount: z.number(),
  eventCount: z.number(),
  exitCount: z.number(),
  formationCount: z.number(),
  fundingCount: z.number(),
  otherCount: z.number(),
  relocationCount: z.number(),
  year: z.number(),
});

export const startupMapResponseSchema = z.object({
  companies: z.array(startupMapCompanySchema),
  resources: z.array(curatedResourceSchema),
  facets: z.object({
    counties: z.array(startupMapFacetSchema),
    founded: z.array(startupMapFacetSchema),
    funding: z.array(startupMapFacetSchema),
    headcounts: z.array(startupMapFacetSchema),
    lifecycles: z.array(startupMapFacetSchema),
    revenue: z.array(startupMapFacetSchema),
    sectors: z.array(startupMapFacetSchema),
    signals: z.array(startupMapFacetSchema),
    stages: z.array(startupMapFacetSchema),
  }),
  summary: z.object({
    generatedAt: z.string(),
    totalCompanies: z.number(),
    visibleCompanies: z.number(),
    visibleLocations: z.number(),
  }),
  timeline: z.object({
    coverage: z.object({
      companiesWithTimelineData: z.number(),
      companiesWithYearFounded: z.number(),
      coverageRatio: z.number(),
      datedEventCount: z.number(),
      level: z.enum(["none", "thin", "usable"]),
      profileSeedCount: z.number(),
      sourcedEventCount: z.number(),
      structuredFoundingEventCount: z.number(),
      undatedEventCount: z.number(),
    }),
    events: z.array(startupTimelineEventSchema),
    yearBuckets: z.array(startupTimelineYearBucketSchema),
  }),
});
