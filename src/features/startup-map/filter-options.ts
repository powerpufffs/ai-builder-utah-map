export type StartupMapFilterKey =
  | "county"
  | "founded"
  | "funding"
  | "headcount"
  | "lifecycle"
  | "revenue"
  | "sector"
  | "signal"
  | "stage";

export type RangeFilterOption = {
  label: string;
  max: number | null;
  min: number | null;
  slug: string;
};

export type StaticFilterOption = {
  label: string;
  slug: string;
};

export const headcountFilterOptions: RangeFilterOption[] = [
  { label: "1-10", max: 10, min: 1, slug: "1-10" },
  { label: "11-50", max: 50, min: 11, slug: "11-50" },
  { label: "51-200", max: 200, min: 51, slug: "51-200" },
  { label: "201-500", max: 500, min: 201, slug: "201-500" },
  { label: "501-1K", max: 1000, min: 501, slug: "501-1k" },
  { label: "1K+", max: null, min: 1001, slug: "1k-plus" },
];

export const foundedFilterOptions: RangeFilterOption[] = [
  { label: "Pre-2000", max: 1999, min: null, slug: "pre-2000" },
  { label: "2000-2009", max: 2009, min: 2000, slug: "2000-2009" },
  { label: "2010-2015", max: 2015, min: 2010, slug: "2010-2015" },
  { label: "2016-2020", max: 2020, min: 2016, slug: "2016-2020" },
  { label: "2021+", max: null, min: 2021, slug: "2021-plus" },
];

export const revenueFilterOptions: RangeFilterOption[] = [
  { label: "<$1M", max: 999_999, min: 0, slug: "lt-1m" },
  { label: "$1M-$10M", max: 9_999_999, min: 1_000_000, slug: "1m-10m" },
  { label: "$10M-$50M", max: 49_999_999, min: 10_000_000, slug: "10m-50m" },
  { label: "$50M+", max: null, min: 50_000_000, slug: "50m-plus" },
];

export const fundingFilterOptions: RangeFilterOption[] = [
  { label: "<$1M", max: 999_999, min: 0, slug: "lt-1m" },
  { label: "$1M-$10M", max: 9_999_999, min: 1_000_000, slug: "1m-10m" },
  { label: "$10M-$100M", max: 99_999_999, min: 10_000_000, slug: "10m-100m" },
  { label: "$100M+", max: null, min: 100_000_000, slug: "100m-plus" },
];

export const signalFilterOptions: StaticFilterOption[] = [
  { label: "Investor ready", slug: "investor-ready" },
  { label: "Verified", slug: "verified" },
  { label: "Hiring", slug: "hiring" },
  { label: "Raising", slug: "raising" },
  { label: "Recently confirmed", slug: "recently-confirmed" },
  { label: "Needs update", slug: "needs-update" },
  { label: "Unclaimed", slug: "unclaimed" },
  { label: "Has website", slug: "has-website" },
];

export const lifecycleFilterOptions: StaticFilterOption[] = [
  { label: "Active", slug: "active" },
  { label: "Acquired", slug: "acquired" },
  { label: "IPO", slug: "ipo" },
  { label: "Inactive", slug: "inactive" },
  { label: "Closed", slug: "closed" },
];

export function valueInRange(value: number | null, option: RangeFilterOption) {
  if (value === null) {
    return false;
  }

  const aboveMin = option.min === null || value >= option.min;
  const belowMax = option.max === null || value <= option.max;

  return aboveMin && belowMax;
}
