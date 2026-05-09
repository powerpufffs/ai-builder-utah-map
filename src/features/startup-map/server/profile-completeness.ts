import type { StartupMapCompany, StartupProfileCompleteness } from "../types";

type StartupMapCompanyDraft = Omit<StartupMapCompany, "profileCompleteness">;

const profileCompletenessChecks = [
  { key: "claimed", label: "Claimed by company team", weight: 12 },
  { key: "verified", label: "Verification evidence", weight: 8 },
  { key: "website", label: "Website", weight: 8 },
  { key: "linkedin", label: "LinkedIn", weight: 6 },
  { key: "description", label: "Company description", weight: 12 },
  { key: "sector", label: "Sector", weight: 8 },
  { key: "stage", label: "Stage", weight: 8 },
  { key: "employees", label: "Employee range", weight: 8 },
  { key: "founded", label: "Year founded", weight: 7 },
  { key: "location", label: "Location", weight: 8 },
  { key: "hiring", label: "Hiring status", weight: 10 },
  { key: "freshness", label: "Recent confirmation", weight: 5 },
] as const;

function daysSince(value: string | null) {
  if (!value) {
    return null;
  }

  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return (Date.now() - timestamp) / 86_400_000;
}

function hasFreshDate(value: string | null, maxAgeDays: number) {
  const days = daysSince(value);

  return days !== null && days >= 0 && days <= maxAgeDays;
}

function isExpired(value: string | null) {
  if (!value) {
    return false;
  }

  return new Date(value).getTime() < Date.now();
}

function isVerifiedStatus(status: string) {
  return (
    status === "domain_verified" ||
    status === "founder_confirmed" ||
    status === "state_reviewed"
  );
}

function hasTrustedConfirmation(company: StartupMapCompanyDraft) {
  return (
    Boolean(company.claimedAt) || isVerifiedStatus(company.verificationStatus)
  );
}

function hasMeaningfulDescription(description: string | null) {
  return Boolean(description && description.trim().length >= 80);
}

export function buildProfileCompleteness(
  company: StartupMapCompanyDraft,
): StartupProfileCompleteness {
  const passed = new Set<string>();
  const stale = new Set<string>();

  if (company.claimedAt) {
    passed.add("claimed");
  }

  if (isVerifiedStatus(company.verificationStatus)) {
    passed.add("verified");
  }

  if (company.websiteUrl) {
    passed.add("website");
  }

  if (company.linkedinUrl) {
    passed.add("linkedin");
  }

  if (hasMeaningfulDescription(company.description)) {
    passed.add("description");
  }

  if (company.sectors.length > 0) {
    passed.add("sector");
  }

  if (company.stage) {
    passed.add("stage");
  }

  if (
    company.employeeBand ||
    company.employeeCountMin ||
    company.employeeCountMax
  ) {
    passed.add("employees");
  }

  if (company.yearFounded) {
    passed.add("founded");
  }

  if (company.fullAddress || company.city || company.county) {
    passed.add("location");
  }

  if (
    company.hiringStatus !== "unknown" &&
    !isExpired(company.hiringExpiresAt)
  ) {
    passed.add("hiring");
  } else if (company.hiringStatus !== "unknown") {
    stale.add("hiring");
  }

  if (
    hasTrustedConfirmation(company) &&
    hasFreshDate(company.lastConfirmedAt, 180)
  ) {
    passed.add("freshness");
  } else if (hasTrustedConfirmation(company) && company.lastConfirmedAt) {
    stale.add("freshness");
  }

  const totalWeight = profileCompletenessChecks.reduce(
    (total, check) => total + check.weight,
    0,
  );
  const completedWeight = profileCompletenessChecks.reduce(
    (total, check) => total + (passed.has(check.key) ? check.weight : 0),
    0,
  );
  const score = Math.round((completedWeight / totalWeight) * 100);
  const missing = profileCompletenessChecks.filter(
    (check) => !passed.has(check.key) && !stale.has(check.key),
  );
  const staleItems = profileCompletenessChecks.filter((check) =>
    stale.has(check.key),
  );
  const level =
    score >= 85 &&
    company.claimedAt &&
    isVerifiedStatus(company.verificationStatus)
      ? "investor_ready"
      : score >= 70
        ? "strong"
        : score >= 45
          ? "needs_update"
          : "seed";
  const nextAction =
    missing[0]?.key === "claimed"
      ? "Claim this profile"
      : missing[0]
        ? `Add ${missing[0].label.toLowerCase()}`
        : staleItems[0]
          ? `Refresh ${staleItems[0].label.toLowerCase()}`
          : "Keep this profile fresh";

  return {
    completedWeight,
    level,
    missing,
    nextAction,
    score,
    stale: staleItems,
    totalWeight,
  };
}
