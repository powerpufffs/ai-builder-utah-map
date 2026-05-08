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
  fullAddress: z.string().nullable(),
  hiringStatus: z.string(),
  id: z.string(),
  lastConfirmedAt: z.string().nullable(),
  latitude: z.number(),
  lifecycleStatus: z.string(),
  linkedinUrl: z.string().nullable(),
  longitude: z.number(),
  name: z.string(),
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
});

export const startupMapResponseSchema = z.object({
  companies: z.array(startupMapCompanySchema),
  facets: z.object({
    counties: z.array(startupMapFacetSchema),
    sectors: z.array(startupMapFacetSchema),
    stages: z.array(startupMapFacetSchema),
  }),
  summary: z.object({
    generatedAt: z.string(),
    totalCompanies: z.number(),
    visibleCompanies: z.number(),
    visibleLocations: z.number(),
  }),
});
