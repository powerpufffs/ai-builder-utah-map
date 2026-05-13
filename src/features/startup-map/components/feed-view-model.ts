import {
  BriefcaseBusiness,
  DollarSign,
  Megaphone,
  Package,
  ShieldCheck,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import {
  isActiveHiringSignal,
  isActiveRaisingSignal,
  isExpired,
  profileCompletenessLevelLabels,
} from "../profile-incentives";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupTimelineEvent,
  StartupTimelineEventType,
} from "../types";

export type FeedFilter =
  | "all"
  | "hiring"
  | "funding"
  | "product"
  | "milestones";
export type FeedCategory = Exclude<FeedFilter, "all">;

export type FeedItem = {
  amountLabel: string | null;
  body: string;
  category: FeedCategory;
  company: StartupMapCompany;
  confidenceScore: number;
  dateLabel: string;
  icon: LucideIcon;
  id: string;
  sourceCount: number;
  sourceLabel: string;
  sourceUrl: string | null;
  sortTime: number;
  title: string;
  typeLabel: string;
};

export type PromotedFeedItem = FeedItem & {
  promotionSignals: Array<"hiring" | "raising">;
};

export const feedFilters: Array<{ label: string; value: FeedFilter }> = [
  { label: "All", value: "all" },
  { label: "Hiring", value: "hiring" },
  { label: "Funding", value: "funding" },
  { label: "Product", value: "product" },
  { label: "Milestones", value: "milestones" },
];

const eventDateFormatter = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const relativeDateFormatter = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

function cleanDisplayText(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const cleaned = value
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || null;
}

function formatTitleCase(value: string) {
  return value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatSentenceCase(value: string) {
  const title = formatTitleCase(value);

  return title ? `${title.charAt(0)}${title.slice(1).toLowerCase()}` : title;
}

function normalizeComparableText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function meaningfulSummary(title: string, summary: string | null) {
  if (!summary) {
    return null;
  }

  const normalizedTitle = normalizeComparableText(title);
  const normalizedSummary = normalizeComparableText(summary);

  if (
    normalizedSummary.length < 24 ||
    normalizedTitle.includes(normalizedSummary) ||
    normalizedSummary.includes(normalizedTitle)
  ) {
    return null;
  }

  return summary;
}

function formatAmount(amount: number | null) {
  if (!amount) {
    return null;
  }

  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(1)}B`;
  }

  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }

  return `$${amount.toLocaleString()}`;
}

function timestampFromDate(value: string | null) {
  if (!value) {
    return 0;
  }

  const timestamp = new Date(
    value.length === 10 ? `${value}T12:00:00` : value,
  ).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatFeedDate(timestamp: number) {
  if (timestamp <= 0) {
    return "Date pending";
  }

  const dayDelta = Math.round((timestamp - Date.now()) / 86_400_000);
  const absoluteDate = eventDateFormatter.format(new Date(timestamp));

  if (Math.abs(dayDelta) < 45) {
    return `${relativeDateFormatter.format(dayDelta, "day")} / ${absoluteDate}`;
  }

  const monthDelta = Math.round(dayDelta / 30);

  if (Math.abs(monthDelta) < 18) {
    return `${relativeDateFormatter.format(monthDelta, "month")} / ${absoluteDate}`;
  }

  const yearDelta = Math.round(dayDelta / 365);

  return `${relativeDateFormatter.format(yearDelta, "year")} / ${absoluteDate}`;
}

function eventCategory(eventType: StartupTimelineEventType): FeedCategory {
  if (eventType === "hiring_update") {
    return "hiring";
  }

  if (eventType === "funding" || eventType === "valuation") {
    return "funding";
  }

  if (eventType === "product_launch") {
    return "product";
  }

  return "milestones";
}

function iconForEvent(eventType: StartupTimelineEventType): LucideIcon {
  if (eventType === "hiring_update") {
    return BriefcaseBusiness;
  }

  if (eventType === "funding" || eventType === "valuation") {
    return DollarSign;
  }

  if (eventType === "product_launch") {
    return Package;
  }

  if (eventType === "award") {
    return Trophy;
  }

  return Megaphone;
}

function sourcePreviewLabel(event: StartupTimelineEvent) {
  const labels = event.sources
    .map((source) => {
      const publisher = cleanDisplayText(source.publisher);
      const title = cleanDisplayText(source.title);

      return publisher ?? title ?? cleanDisplayText(source.url);
    })
    .filter((label): label is string => Boolean(label));
  const uniqueLabels = [...new Set(labels)];

  if (uniqueLabels.length === 0) {
    return event.sourceLabel;
  }

  return uniqueLabels.length > 1
    ? `${uniqueLabels[0]} +${uniqueLabels.length - 1}`
    : uniqueLabels[0]!;
}

function buildEventFeedItem(
  event: StartupTimelineEvent,
  company: StartupMapCompany,
): FeedItem {
  const sourceUrl =
    event.sources.find((source) => Boolean(source.url))?.url ?? null;
  const sourceTimestamp = event.sources
    .map((source) => timestampFromDate(source.publishedAt))
    .filter((timestamp) => timestamp > 0)
    .toSorted((a, b) => b - a)[0];
  const yearTimestamp = event.year
    ? new Date(event.year, 0, 1, 12).getTime()
    : 0;
  const sortTime =
    timestampFromDate(event.eventDate) || sourceTimestamp || yearTimestamp;
  const cleanTitle = cleanDisplayText(event.title) ?? event.title;
  const companyInTitle = normalizeComparableText(cleanTitle).includes(
    normalizeComparableText(event.companyName),
  );
  const title = companyInTitle
    ? cleanTitle
    : `${event.companyName}: ${cleanTitle}`;
  const summary = meaningfulSummary(title, cleanDisplayText(event.summary));

  return {
    amountLabel: formatAmount(event.amountUsd),
    body:
      summary ??
      `${formatSentenceCase(event.eventType)} update sourced from ${
        event.sourceLabel
      }.`,
    category: eventCategory(event.eventType),
    company,
    confidenceScore: event.confidenceScore,
    dateLabel: sortTime > 0 ? formatFeedDate(sortTime) : "Date pending",
    icon: iconForEvent(event.eventType),
    id: event.id,
    sourceCount: event.sources.length,
    sourceLabel: sourcePreviewLabel(event),
    sourceUrl,
    sortTime,
    title,
    typeLabel: formatTitleCase(event.eventType),
  };
}

function buildHiringFeedItem(company: StartupMapCompany): FeedItem {
  const sortTime =
    timestampFromDate(company.hiringVerifiedAt) ||
    timestampFromDate(company.lastConfirmedAt) ||
    timestampFromDate(company.claimedAt);
  const hiringExpired = isExpired(company.hiringExpiresAt);

  return {
    amountLabel: null,
    body: hiringExpired
      ? "Hiring signal is visible but needs a fresh confirmation."
      : "Hiring signal is active on the company profile.",
    category: "hiring",
    company,
    confidenceScore: hiringExpired ? 45 : 70,
    dateLabel: formatFeedDate(sortTime),
    icon: BriefcaseBusiness,
    id: `hiring-${company.id}`,
    sourceCount: 0,
    sourceLabel: company.claimedAt ? "Claimed profile" : "Profile field",
    sourceUrl: company.websiteUrl,
    sortTime,
    title: `${company.name} is now hiring`,
    typeLabel: hiringExpired ? "Hiring Refresh" : "Hiring",
  };
}

function buildPromotedFeedItem(company: StartupMapCompany): PromotedFeedItem {
  const hiringActive = isActiveHiringSignal(company);
  const raisingActive = isActiveRaisingSignal(company);
  const promotionSignals = [
    hiringActive ? "hiring" : null,
    raisingActive ? "raising" : null,
  ].filter((signal): signal is "hiring" | "raising" => Boolean(signal));
  const sortTime =
    Math.max(
      timestampFromDate(company.fundraisingUpdatedAt),
      timestampFromDate(company.hiringVerifiedAt),
      timestampFromDate(company.lastConfirmedAt),
      timestampFromDate(company.claimedAt),
    ) || Date.now();
  const title =
    hiringActive && raisingActive
      ? `${company.name} is hiring and raising`
      : raisingActive
        ? `${company.name} is raising ${
            company.fundraisingDesiredRound ?? "a round"
          }`
        : `${company.name} is hiring`;
  const body = [
    raisingActive && company.fundraisingDesiredRound
      ? `Desired round: ${company.fundraisingDesiredRound}.`
      : null,
    hiringActive && company.hiringPageUrl ? "Jobs link is live." : null,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    amountLabel: null,
    body: body || "Company-confirmed signal is active on the profile.",
    category: raisingActive ? "funding" : "hiring",
    company,
    confidenceScore: 80,
    dateLabel: formatFeedDate(sortTime),
    icon: raisingActive ? DollarSign : BriefcaseBusiness,
    id: `promoted-${company.id}`,
    promotionSignals,
    sourceCount: 0,
    sourceLabel: company.claimedAt ? "Claimed profile" : "Verified update",
    sourceUrl:
      (raisingActive ? company.fundraisingUrl : null) ??
      (hiringActive ? company.hiringPageUrl : null) ??
      company.websiteUrl,
    sortTime,
    title,
    typeLabel:
      hiringActive && raisingActive
        ? "Hiring + Raising"
        : raisingActive
          ? "Raising"
          : "Hiring",
  };
}

function buildSeedFeedItem(company: StartupMapCompany): FeedItem {
  const sortTime =
    timestampFromDate(company.lastConfirmedAt) ||
    timestampFromDate(company.claimedAt);
  const completenessLabel =
    profileCompletenessLevelLabels[company.profileCompleteness.level];

  return {
    amountLabel: null,
    body:
      company.description ??
      "Seed profile is ready for founder confirmation and sourced updates.",
    category: "milestones",
    company,
    confidenceScore: 35,
    dateLabel: formatFeedDate(sortTime),
    icon: ShieldCheck,
    id: `profile-${company.id}`,
    sourceCount: 0,
    sourceLabel: completenessLabel,
    sourceUrl: company.websiteUrl,
    sortTime,
    title: `${company.name} profile is live on the Utah Startup Map`,
    typeLabel: "Profile Update",
  };
}

export function buildPromotedFeedItems(data: StartupMapResponse) {
  return data.companies
    .filter(
      (company) =>
        isActiveHiringSignal(company) || isActiveRaisingSignal(company),
    )
    .map(buildPromotedFeedItem)
    .toSorted((a, b) => {
      const signalDelta = b.promotionSignals.length - a.promotionSignals.length;

      if (signalDelta !== 0) {
        return signalDelta;
      }

      return (
        b.sortTime - a.sortTime || a.company.name.localeCompare(b.company.name)
      );
    });
}

export function buildFeedItems(data: StartupMapResponse) {
  const companyById = new Map(
    data.companies.map((company) => [company.id, company]),
  );
  const eventItems = data.timeline.events
    .filter((event) => event.sourceKind === "company_event")
    .map((event) => {
      const company = companyById.get(event.companyId);

      return company ? buildEventFeedItem(event, company) : null;
    })
    .filter((item): item is FeedItem => Boolean(item));
  const hiringItems = data.companies
    .filter((company) => company.hiringStatus === "hiring")
    .map(buildHiringFeedItem);
  const primaryItems = [...eventItems, ...hiringItems];
  const items =
    primaryItems.length > 0
      ? primaryItems
      : data.companies
          .toSorted((a, b) => {
            const scoreDelta =
              b.profileCompleteness.score - a.profileCompleteness.score;

            return scoreDelta || a.name.localeCompare(b.name);
          })
          .slice(0, 32)
          .map(buildSeedFeedItem);

  return items.toSorted((a, b) => {
    const dateDelta = b.sortTime - a.sortTime;

    return dateDelta || a.company.name.localeCompare(b.company.name);
  });
}

export function matchesFilter(item: FeedItem, filter: FeedFilter) {
  return filter === "all" || item.category === filter;
}

export function confidenceLabel(score: number) {
  if (score >= 70) {
    return "High confidence";
  }

  if (score >= 45) {
    return "Medium confidence";
  }

  return "Needs source";
}
