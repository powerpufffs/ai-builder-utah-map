export type MapProviderKind = "maplibre" | "mapbox";

export type StartupMapView =
  | "map"
  | "timeline"
  | "graph"
  | "profiles"
  | "admin";

export type StartupMapSector = {
  name: string;
  slug: string;
};

export type StartupMapStage = {
  name: string;
  slug: string;
};

export type StartupMapCompany = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  yearFounded: number | null;
  stage: StartupMapStage | null;
  sectors: StartupMapSector[];
  employeeBand: string | null;
  employeeCountMin: number | null;
  employeeCountMax: number | null;
  fundingTotalUsd: number | null;
  lifecycleStatus: string;
  hiringStatus: string;
  verificationStatus: string;
  lastConfirmedAt: string | null;
  revenueUsd: number | null;
  city: string | null;
  county: string | null;
  state: string;
  fullAddress: string | null;
  latitude: number;
  longitude: number;
  coordinatePrecision: "address" | "city" | "county" | "state";
};

export type StartupMapFacet = {
  label: string;
  slug: string;
  count: number;
};

export type StartupTimelineEventType =
  | "founded"
  | "incorporated"
  | "funding"
  | "valuation"
  | "product_launch"
  | "acquisition"
  | "ipo"
  | "shutdown"
  | "relocation"
  | "expansion"
  | "hiring_update"
  | "award"
  | "patent"
  | "other";

export type StartupTimelineCoverageLevel = "none" | "thin" | "usable";

export type StartupTimelineEvent = {
  id: string;
  companyId: string;
  companySlug: string;
  companyName: string;
  eventType: StartupTimelineEventType;
  eventDate: string | null;
  year: number | null;
  title: string;
  summary: string | null;
  amountUsd: number | null;
  confidenceScore: number;
  verificationStatus: string;
  sourceKind: "company_event" | "profile_field";
  sourceLabel: string;
};

export type StartupTimelineYearBucket = {
  year: number;
  eventCount: number;
  formationCount: number;
  fundingCount: number;
  exitCount: number;
  closureCount: number;
  relocationCount: number;
  otherCount: number;
};

export type StartupTimelineCoverage = {
  level: StartupTimelineCoverageLevel;
  profileSeedCount: number;
  sourcedEventCount: number;
  structuredFoundingEventCount: number;
  datedEventCount: number;
  undatedEventCount: number;
  companiesWithTimelineData: number;
  companiesWithYearFounded: number;
  coverageRatio: number;
};

export type StartupMapResponse = {
  companies: StartupMapCompany[];
  facets: {
    counties: StartupMapFacet[];
    founded: StartupMapFacet[];
    funding: StartupMapFacet[];
    headcounts: StartupMapFacet[];
    lifecycles: StartupMapFacet[];
    revenue: StartupMapFacet[];
    sectors: StartupMapFacet[];
    signals: StartupMapFacet[];
    stages: StartupMapFacet[];
  };
  summary: {
    totalCompanies: number;
    visibleCompanies: number;
    visibleLocations: number;
    generatedAt: string;
  };
  timeline: {
    coverage: StartupTimelineCoverage;
    events: StartupTimelineEvent[];
    yearBuckets: StartupTimelineYearBucket[];
  };
};
