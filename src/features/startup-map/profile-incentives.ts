import type { StartupMapCompany } from "./types";

export type StartupProfileBadgeTone =
  | "blue"
  | "cyan"
  | "gold"
  | "green"
  | "muted"
  | "orange"
  | "yellow";

export type StartupProfileBadge = {
  label: string;
  tone: StartupProfileBadgeTone;
};

export const profileCompletenessLevelLabels = {
  investor_ready: "Investor ready",
  needs_update: "Needs update",
  seed: "Seed profile",
  strong: "Strong profile",
} satisfies Record<StartupMapCompany["profileCompleteness"]["level"], string>;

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

export function isRecentlyConfirmed(value: string | null, maxAgeDays = 180) {
  const days = daysSince(value);

  return days !== null && days >= 0 && days <= maxAgeDays;
}

export function isExpired(value: string | null) {
  if (!value) {
    return false;
  }

  return new Date(value).getTime() < Date.now();
}

export function isActiveHiringSignal(company: StartupMapCompany) {
  return (
    company.hiringStatus === "hiring" && !isExpired(company.hiringExpiresAt)
  );
}

export function isActiveRaisingSignal(company: StartupMapCompany) {
  return (
    company.fundraisingStatus === "raising" &&
    !isExpired(company.fundraisingExpiresAt)
  );
}

export function profileSignalRingColor(company: StartupMapCompany) {
  if (isActiveRaisingSignal(company)) {
    return "#f2c96d";
  }

  if (isActiveHiringSignal(company)) {
    return "#8bd17c";
  }

  return null;
}

function isVerifiedStatus(status: string) {
  return (
    status === "domain_verified" ||
    status === "founder_confirmed" ||
    status === "state_reviewed"
  );
}

export function hasTrustedFreshness(
  company: StartupMapCompany,
  maxAgeDays = 180,
) {
  return (
    (Boolean(company.claimedAt) ||
      isVerifiedStatus(company.verificationStatus)) &&
    isRecentlyConfirmed(company.lastConfirmedAt, maxAgeDays)
  );
}

function verificationBadge(status: string): StartupProfileBadge {
  if (status === "founder_confirmed") {
    return { label: "Founder confirmed", tone: "cyan" };
  }

  if (status === "domain_verified") {
    return { label: "Domain verified", tone: "cyan" };
  }

  if (status === "state_reviewed") {
    return { label: "State reviewed", tone: "blue" };
  }

  if (status === "pending") {
    return { label: "Verification pending", tone: "yellow" };
  }

  return { label: "Seed profile", tone: "muted" };
}

export function buildProfileBadges(
  company: StartupMapCompany,
): StartupProfileBadge[] {
  const badges: StartupProfileBadge[] = [
    verificationBadge(company.verificationStatus),
    company.claimedAt
      ? { label: "Claimed", tone: "green" }
      : { label: "Unclaimed", tone: "orange" },
  ];

  if (company.profileCompleteness.level === "investor_ready") {
    badges.push({ label: "Investor ready", tone: "cyan" });
  } else if (company.profileCompleteness.level === "strong") {
    badges.push({ label: "Strong profile", tone: "green" });
  } else if (company.profileCompleteness.level === "needs_update") {
    badges.push({ label: "Needs update", tone: "yellow" });
  }

  if (company.hiringStatus === "hiring") {
    badges.push({
      label: isExpired(company.hiringExpiresAt) ? "Hiring stale" : "Hiring",
      tone: isExpired(company.hiringExpiresAt) ? "yellow" : "cyan",
    });
  }

  if (company.fundraisingStatus === "raising") {
    badges.push({
      label: isExpired(company.fundraisingExpiresAt)
        ? "Raising stale"
        : "Raising",
      tone: isExpired(company.fundraisingExpiresAt) ? "yellow" : "gold",
    });
  }

  if (hasTrustedFreshness(company)) {
    badges.push({ label: "Fresh", tone: "green" });
  } else if (
    company.lastConfirmedAt &&
    (company.claimedAt || isVerifiedStatus(company.verificationStatus))
  ) {
    badges.push({ label: "Needs refresh", tone: "yellow" });
  }

  return badges;
}
