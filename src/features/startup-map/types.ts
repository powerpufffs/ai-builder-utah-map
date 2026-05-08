export type MapProviderKind = "maplibre" | "mapbox";

export type StartupMapView = "map" | "timeline" | "graph" | "profiles";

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
  stage: StartupMapStage | null;
  sectors: StartupMapSector[];
  employeeBand: string | null;
  employeeCountMin: number | null;
  employeeCountMax: number | null;
  lifecycleStatus: string;
  hiringStatus: string;
  verificationStatus: string;
  lastConfirmedAt: string | null;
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

export type StartupMapResponse = {
  companies: StartupMapCompany[];
  facets: {
    sectors: StartupMapFacet[];
    stages: StartupMapFacet[];
    counties: StartupMapFacet[];
  };
  summary: {
    totalCompanies: number;
    visibleCompanies: number;
    visibleLocations: number;
    generatedAt: string;
  };
};
