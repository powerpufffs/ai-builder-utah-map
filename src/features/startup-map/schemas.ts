import { z } from "zod";

const startupMapFacetSchema = z.object({
  count: z.number(),
  label: z.string(),
  slug: z.string(),
});

const startupMapCompanySchema = z.object({
  city: z.string().nullable(),
  coordinatePrecision: z.enum(["address", "city", "county", "state"]),
  county: z.string().nullable(),
  description: z.string().nullable(),
  employeeBand: z.string().nullable(),
  employeeCountMax: z.number().nullable(),
  employeeCountMin: z.number().nullable(),
  fundingTotalUsd: z.number().nullable(),
  fullAddress: z.string().nullable(),
  hiringStatus: z.string(),
  id: z.string(),
  lastConfirmedAt: z.string().nullable(),
  latitude: z.number(),
  lifecycleStatus: z.string(),
  linkedinUrl: z.string().nullable(),
  longitude: z.number(),
  name: z.string(),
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
