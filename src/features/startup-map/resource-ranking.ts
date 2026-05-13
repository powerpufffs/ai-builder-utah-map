// oxlint-disable max-lines eslint/max-lines
import {
  resourceOptionLabels,
  type CuratedResource,
  type ResourceSelection,
  type ResourceSelectionDimension,
} from "./resource-taxonomy";
import { hasTrustedFreshness } from "./profile-incentives";
import type { StartupMapCompany } from "./types";

type BaseResourceSearchResult = {
  id: string;
  matchReasons: string[];
  nextStep: string;
  score: number;
  summary: string;
  title: string;
  trustLabel: string;
};

export type CompanyResourceSearchResult = BaseResourceSearchResult & {
  company: StartupMapCompany;
  kind: "company";
};

export type CuratedResourceSearchResult = BaseResourceSearchResult & {
  kind: "resource";
  resource: CuratedResource;
};

export type ResourceSearchResult =
  | CompanyResourceSearchResult
  | CuratedResourceSearchResult;

export type ResourceBriefingStats = {
  activeLabels: string[];
  companyResultCount: number;
  directContactResourceCount: number;
  hiringNowCount: number;
  recentlyConfirmedCount: number;
  resourceResultCount: number;
  topCounties: string[];
  topSectors: string[];
  verifiedOrClaimedCount: number;
};

const dimensionWeights = {
  context: 20,
  intent: 35,
  location: 15,
  sector: 15,
  stage: 10,
} satisfies Record<ResourceSelectionDimension, number>;

const dimensions: ResourceSelectionDimension[] = [
  "intent",
  "context",
  "location",
  "sector",
  "stage",
];

function selectionIsEmpty(selection: ResourceSelection) {
  return dimensions.every((dimension) => selection[dimension].length === 0);
}

function toSlug(value: string | null | undefined) {
  return (value ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function labelFor(dimension: ResourceSelectionDimension, slug: string) {
  return resourceOptionLabels[dimension][slug] ?? slug;
}

const companyRegionTagsByCountySlug: Record<string, string[]> = {
  "beaver-county": ["southern-utah", "rural-utah"],
  "box-elder-county": ["northern-utah", "rural-utah"],
  "cache-county": ["northern-utah", "rural-utah"],
  "carbon-county": ["eastern-utah", "rural-utah"],
  "daggett-county": ["eastern-utah", "rural-utah"],
  "davis-county": ["northern-wasatch"],
  "duchesne-county": ["eastern-utah", "rural-utah"],
  "emery-county": ["eastern-utah", "rural-utah"],
  "garfield-county": ["southern-utah", "rural-utah"],
  "grand-county": ["eastern-utah", "rural-utah"],
  "iron-county": ["southern-utah", "rural-utah"],
  "juab-county": ["central-utah", "rural-utah"],
  "kane-county": ["southern-utah", "rural-utah"],
  "millard-county": ["central-utah", "rural-utah"],
  "morgan-county": ["northern-wasatch", "rural-utah"],
  "piute-county": ["central-utah", "rural-utah"],
  "rich-county": ["northern-utah", "rural-utah"],
  "salt-lake-county": ["salt-lake-county"],
  "san-juan-county": ["eastern-utah", "rural-utah"],
  "sanpete-county": ["central-utah", "rural-utah"],
  "sevier-county": ["central-utah", "rural-utah"],
  "summit-county": ["rural-utah"],
  "tooele-county": ["northern-wasatch", "rural-utah"],
  "uintah-county": ["eastern-utah", "rural-utah"],
  "utah-county": ["utah-county"],
  "wasatch-county": ["rural-utah"],
  "washington-county": ["washington-county", "southern-utah", "rural-utah"],
  "wayne-county": ["central-utah", "rural-utah"],
  "weber-county": ["weber-county", "northern-wasatch"],
};

function companySectorTags(company: StartupMapCompany) {
  const text = [
    company.name,
    company.description,
    ...company.sectors.flatMap((sector) => [sector.name, sector.slug]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const tags = new Set<string>();

  if (/software|saas|cloud|enterprise|platform/.test(text)) {
    tags.add("saas");
    tags.add("software-it");
  }

  if (/agri|farm|food|ranch|crop/.test(text)) {
    tags.add("agriculture");
  }

  if (/consumer|packaged|cpg|brand|retail/.test(text)) {
    tags.add("consumer-packaged-goods");
  }

  if (/manufactur|industrial|fabricat|hardware|machin|factory/.test(text)) {
    tags.add("manufacturing");
  }

  if (/hospitality|restaurant|food service|tourism|hotel/.test(text)) {
    tags.add("hospitality-food-services");
  }

  if (/arts|entertainment|recreation|creator|creative/.test(text)) {
    tags.add("arts-recreation");
  }

  if (/fintech|financial|bank|lending|loan|payment|insurance/.test(text)) {
    tags.add("financial-services");
  }

  if (/life science|biotech|bio|health|therapeutic|diagnostic/.test(text)) {
    tags.add("life-sciences");
  }

  if (/medical device|medtech|device|fda|clinical/.test(text)) {
    tags.add("medical-device");
  }

  if (/deep tech|research|robotic|quantum|sensor|materials|patent/.test(text)) {
    tags.add("deep-tech");
  }

  if (/ai|artificial|data|analytics|machine learning|automation/.test(text)) {
    tags.add("ai-data");
  }

  if (/aerospace|defense|space|aviation|drone|dual-use/.test(text)) {
    tags.add("aerospace-defense");
  }

  return tags;
}

function companyLocationTags(company: StartupMapCompany) {
  const tags = new Set<string>();
  const countySlug = toSlug(company.county);

  if (countySlug) {
    const normalizedCountySlug = countySlug.endsWith("-county")
      ? countySlug
      : `${countySlug}-county`;

    tags.add(normalizedCountySlug);

    for (const regionTag of companyRegionTagsByCountySlug[
      normalizedCountySlug
    ] ?? []) {
      tags.add(regionTag);
    }
  }

  const citySlug = toSlug(company.city);

  if (citySlug === "salt-lake-city") {
    tags.add("salt-lake-county");
  }

  if (citySlug === "provo" || citySlug === "lehi") {
    tags.add("utah-county");
  }

  if (citySlug === "ogden") {
    tags.add("weber-county");
  }

  if (citySlug === "st-george") {
    tags.add("washington-county");
  }

  if (
    tags.has("washington-county") ||
    (tags.size > 0 &&
      !tags.has("salt-lake-county") &&
      !tags.has("utah-county") &&
      !tags.has("weber-county"))
  ) {
    tags.add("rural-utah");
  }

  tags.add("statewide");
  return tags;
}

function companyStageTags(company: StartupMapCompany) {
  const text = [company.stage?.name, company.stage?.slug, company.employeeBand]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const tags = new Set<string>();
  const minEmployees = company.employeeCountMin ?? null;

  if (/idea|concept/.test(text)) {
    tags.add("idea");
  }

  if (
    /pre-seed|preseed|seed/.test(text) ||
    minEmployees === null ||
    minEmployees <= 10
  ) {
    tags.add("pre-seed");
    tags.add("early-stage");
  }

  if (/early|series a|series b|startup/.test(text)) {
    tags.add("early-stage");
  }

  if (
    /paying|customer|revenue|growth|series a|series b/.test(text) ||
    (minEmployees !== null && minEmployees >= 11)
  ) {
    tags.add("paying-customers");
  }

  if (
    /growth|series b|series c|scale/.test(text) ||
    (minEmployees !== null && minEmployees >= 11)
  ) {
    tags.add("growth");
    tags.add("late-stage-growth");
  }

  if (
    /established|late|enterprise/.test(text) ||
    (minEmployees !== null && minEmployees >= 51) ||
    (company.yearFounded !== null && company.yearFounded <= 2016)
  ) {
    tags.add("established");
    tags.add("late-stage-growth");
  }

  return tags;
}

function companyIsVerifiedOrClaimed(company: StartupMapCompany) {
  return (
    Boolean(company.claimedAt) ||
    company.verificationStatus === "domain_verified" ||
    company.verificationStatus === "founder_confirmed" ||
    company.verificationStatus === "state_reviewed"
  );
}

function scoreDimension({
  dimension,
  labels,
  selected,
  tags,
}: {
  dimension: ResourceSelectionDimension;
  labels: string[];
  selected: string[];
  tags: Set<string>;
}) {
  if (selected.length === 0) {
    return 0;
  }

  const matched = selected.filter((slug) => tags.has(slug));

  if (matched.length === 0) {
    return 0;
  }

  labels.push(...matched.slice(0, 3).map((slug) => labelFor(dimension, slug)));

  return Math.round(
    dimensionWeights[dimension] * Math.min(1, matched.length / selected.length),
  );
}

function rankCompany(
  company: StartupMapCompany,
  selection: ResourceSelection,
  emptySelection: boolean,
): CompanyResourceSearchResult {
  const sectorTags = companySectorTags(company);
  const locationTags = companyLocationTags(company);
  const stageTags = companyStageTags(company);
  const labels: string[] = [];
  let score = emptySelection ? company.profileCompleteness.score / 4 : 0;

  score += scoreDimension({
    dimension: "sector",
    labels,
    selected: selection.sector,
    tags: sectorTags,
  });
  score += scoreDimension({
    dimension: "location",
    labels,
    selected: selection.location,
    tags: locationTags,
  });
  score += scoreDimension({
    dimension: "stage",
    labels,
    selected: selection.stage,
    tags: stageTags,
  });

  if (
    selection.intent.includes("jobs-hiring") &&
    company.hiringStatus === "hiring"
  ) {
    score += 32;
    labels.push("Hiring now");
  }

  if (
    selection.intent.includes("find-investors") &&
    (company.profileCompleteness.level === "investor_ready" ||
      company.profileCompleteness.level === "strong" ||
      companyIsVerifiedOrClaimed(company))
  ) {
    score += 22;
    labels.push("Investor-readable profile");
  }

  if (
    (selection.intent.includes("find-investors") ||
      selection.intent.includes("find-funding") ||
      selection.intent.includes("scale-business")) &&
    company.fundingTotalUsd !== null
  ) {
    score += 8;
    labels.push("Funding history");
  }

  if (
    (selection.intent.includes("find-investors") ||
      selection.intent.includes("scale-business") ||
      selection.intent.includes("expand-international")) &&
    company.revenueUsd !== null
  ) {
    score += 8;
    labels.push("Revenue signal");
  }

  if (
    (selection.intent.includes("peer-companies") ||
      selection.intent.includes("customers-partners")) &&
    (sectorTags.size > 0 || locationTags.size > 1)
  ) {
    score += 14;
    labels.push("Peer/company signal");
  }

  if (
    selection.intent.includes("start-company") &&
    (stageTags.has("pre-seed") || stageTags.has("early-stage"))
  ) {
    score += 10;
    labels.push("Early company peer");
  }

  if (
    selection.intent.includes("join-community") ||
    selection.intent.includes("find-workspace") ||
    selection.intent.includes("get-training")
  ) {
    score -= 8;
  }

  if (
    selection.intent.includes("scale-business") &&
    (stageTags.has("growth") || stageTags.has("established"))
  ) {
    score += 12;
    labels.push("Scale-stage peer");
  }

  if (
    selection.intent.includes("expand-international") &&
    (stageTags.has("growth") ||
      stageTags.has("established") ||
      sectorTags.has("agriculture") ||
      sectorTags.has("medical-device") ||
      sectorTags.has("manufacturing"))
  ) {
    score += 12;
    labels.push("Expansion-relevant peer");
  }

  if (
    selection.intent.includes("commercialize-research") &&
    (sectorTags.has("deep-tech") ||
      sectorTags.has("ai-data") ||
      sectorTags.has("life-sciences") ||
      sectorTags.has("medical-device"))
  ) {
    score += 14;
    labels.push("Commercialization peer");
  }

  if (selection.intent.includes("claim-update") && !company.claimedAt) {
    score += 24;
    labels.push("Unclaimed profile");
  }

  if (
    selection.context.includes("investor-vc") &&
    (company.profileCompleteness.level === "investor_ready" ||
      companyIsVerifiedOrClaimed(company))
  ) {
    score += 14;
    labels.push("Trust signal");
  }

  if (
    selection.context.includes("job-seeker") &&
    company.hiringStatus === "hiring"
  ) {
    score += 16;
    labels.push("Hiring signal");
  }

  if (selection.context.includes("ecosystem-builder") && !company.claimedAt) {
    score += 8;
    labels.push("Needs ecosystem follow-up");
  }

  score += Math.min(8, company.profileCompleteness.score / 12.5);

  if (companyIsVerifiedOrClaimed(company)) {
    score += 5;
  }

  if (hasTrustedFreshness(company)) {
    score += 4;
    labels.push("Recently confirmed");
  }

  const location = [company.city, company.county].filter(Boolean).join(", ");
  const sectorLabel = company.sectors[0]?.name ?? "Unknown sector";

  return {
    company,
    id: company.id,
    kind: "company",
    matchReasons:
      labels.length > 0
        ? [...new Set(labels)].slice(0, 5)
        : [sectorLabel, location || "Utah", "Profile data available"],
    nextStep:
      company.hiringStatus === "hiring"
        ? "Open the profile and verify current hiring or opportunity links."
        : "Open the profile, review trust signals, and use the source links before outreach.",
    score: Math.round(score),
    summary:
      company.description ??
      `${company.name} is a seeded Utah startup profile waiting for a founder-confirmed description.`,
    title: company.name,
    trustLabel: companyIsVerifiedOrClaimed(company)
      ? "Claimed or verified profile"
      : "Seed profile",
  };
}

function tagsForResourceDimension(
  resource: CuratedResource,
  dimension: ResourceSelectionDimension,
) {
  return new Set(resource.tags[dimension]);
}

function rankCuratedResource(
  resource: CuratedResource,
  selection: ResourceSelection,
  emptySelection: boolean,
): CuratedResourceSearchResult {
  const labels: string[] = [];
  let score = emptySelection ? 42 : 0;

  for (const dimension of dimensions) {
    score += scoreDimension({
      dimension,
      labels,
      selected: selection[dimension],
      tags: tagsForResourceDimension(resource, dimension),
    });
  }

  if (resource.url) {
    score += 5;
    labels.push("Direct link");
  }

  if (resource.email) {
    score += 5;
    labels.push("Contact listed");
  }

  if (resource.tags.context.includes("any")) {
    score += 3;
  }

  const audienceLabels = resource.audience.length
    ? resource.audience.slice(0, 2)
    : ["Broad audience"];
  const locationLabels =
    resource.locations.length >= 20
      ? ["Statewide"]
      : resource.locations.slice(0, 2);
  const fallbackReasons = [
    resource.category,
    ...audienceLabels,
    ...locationLabels,
  ].filter(Boolean);

  return {
    id: resource.id,
    kind: "resource",
    matchReasons:
      labels.length > 0
        ? [...new Set(labels)].slice(0, 5)
        : [...new Set(fallbackReasons)].slice(0, 5),
    nextStep: resource.nextStep,
    resource,
    score: Math.round(score),
    summary: resource.summary,
    title: resource.title,
    trustLabel: resource.trustLabel,
  };
}

function countLabels(values: Array<string | null>) {
  const counts = new Map<string, number>();

  for (const value of values) {
    if (!value) {
      continue;
    }

    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts.entries()]
    .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([label]) => label);
}

export function rankResourceResults(
  selection: ResourceSelection,
  companies: StartupMapCompany[],
  resources: CuratedResource[],
) {
  const emptySelection = selectionIsEmpty(selection);
  const companyResults = companies
    .map((company) => rankCompany(company, selection, emptySelection))
    .filter((result) => emptySelection || result.score >= 18);
  const curatedResourceResults = resources
    .map((resource) => rankCuratedResource(resource, selection, emptySelection))
    .filter((result) => emptySelection || result.score >= 18);
  const sortedCompanyResults = companyResults.toSorted(
    (a, b) => b.score - a.score || a.title.localeCompare(b.title),
  );
  const sortedResourceResults = curatedResourceResults.toSorted(
    (a, b) => b.score - a.score || a.title.localeCompare(b.title),
  );
  const results = emptySelection
    ? [
        ...sortedResourceResults.slice(0, 18),
        ...sortedCompanyResults.slice(0, 10),
      ].toSorted((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    : [...sortedResourceResults, ...sortedCompanyResults]
        .toSorted((a, b) => b.score - a.score || a.title.localeCompare(b.title))
        .slice(0, 28);
  const companyMatches = results
    .filter(
      (result): result is CompanyResourceSearchResult =>
        result.kind === "company",
    )
    .map((result) => result.company);
  const resourceMatches = results
    .filter(
      (result): result is CuratedResourceSearchResult =>
        result.kind === "resource",
    )
    .map((result) => result.resource);
  const activeLabels = dimensions.flatMap((dimension) =>
    selection[dimension].map((slug) => labelFor(dimension, slug)),
  );
  const topCounties = countLabels(
    companyMatches.map((company) => company.county),
  );
  const topSectors = countLabels(
    companyMatches.map((company) => company.sectors[0]?.name ?? null),
  );
  const stats: ResourceBriefingStats = {
    activeLabels,
    companyResultCount: companyMatches.length,
    directContactResourceCount: resourceMatches.filter(
      (resource) => resource.email,
    ).length,
    hiringNowCount: companyMatches.filter(
      (company) => company.hiringStatus === "hiring",
    ).length,
    recentlyConfirmedCount: companyMatches.filter((company) =>
      hasTrustedFreshness(company),
    ).length,
    resourceResultCount: resourceMatches.length,
    topCounties,
    topSectors,
    verifiedOrClaimedCount: companyMatches.filter(companyIsVerifiedOrClaimed)
      .length,
  };

  return {
    emptySelection,
    results,
    stats,
  };
}
