import { createHash } from "node:crypto";
import type {
  CompanyRow,
  EventCandidateValue,
  EventType,
  QueryMode,
  SearchResult,
} from "./types";

const CORE_QUERIES = [
  "{name} Utah startup announcement",
  "{name} raises funding Utah",
  "{name} launches product Utah",
  "{name} acquired Utah",
  "{name} expands Utah headquarters",
  "{name} award Utah technology",
];
const DEEP_QUERIES = [
  ...CORE_QUERIES,
  "{name} Series A Series B funding",
  "{name} partnership Utah",
  "{name} hires Utah jobs",
  "{name} layoffs shutdown",
  "{name} founder Utah startup",
  "{name} press release",
];

export function buildQueries(company: CompanyRow, mode: QueryMode) {
  const templates = mode === "deep" ? DEEP_QUERIES : CORE_QUERIES;
  const name = quoteName(company.name);
  const domain = company.normalizedWebsiteDomain;

  return templates.map((template) => {
    const query = template.replaceAll("{name}", name);

    if (!domain) {
      return query;
    }

    return `${query} OR "${domain}"`;
  });
}

export function classifyEvent(company: CompanyRow, result: SearchResult) {
  const title = result.title ?? "Untitled announcement";
  const combined = `${result.title ?? ""} ${result.snippet ?? ""}`;
  const normalized = normalizeSearchText(combined);
  const normalizedName = normalizeSearchText(company.name);
  const companyMentioned = normalized.includes(normalizedName);
  const domainMentioned = company.normalizedWebsiteDomain
    ? result.canonicalUrl.includes(company.normalizedWebsiteDomain)
    : false;
  const eventType = detectEventType(normalized);
  const eventDate = dateToSqlDate(result.publishedAt);
  const amountUsd = extractAmountUsd(combined);
  const confidenceScore = scoreCandidate({
    companyMentioned,
    domainMentioned,
    eventType,
    hasDate: Boolean(eventDate),
    providerScore: result.score,
  });

  if (eventType === "other" && confidenceScore < 72) {
    return null;
  }

  if (!companyMentioned && !domainMentioned && confidenceScore < 78) {
    return null;
  }

  return {
    amountUsd,
    confidenceScore,
    datePrecision: eventDate ? "day" : "unknown",
    dedupeKey: hashValue(
      [
        company.id,
        eventType,
        eventDate ?? "unknown-date",
        normalizeSearchText(title).slice(0, 120),
      ].join("|"),
    ),
    eventDate,
    payload: {
      canonicalUrl: result.canonicalUrl,
      providerRank: result.rank,
      providerScore: result.score,
      publisher: result.publisher,
      sourceUrl: result.url,
    },
    proposedEventType: eventType,
    summary: result.snippet,
    title,
  } satisfies EventCandidateValue;
}

export function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function detectEventType(normalized: string): EventType {
  if (
    /\b(acquired|acquires|acquisition|merger|merged|buys|purchases)\b/.test(
      normalized,
    )
  ) {
    return "acquisition";
  }

  if (
    /\b(ipo|goes public|public offering|nasdaq|nyse|spac)\b/.test(normalized)
  ) {
    return "ipo";
  }

  if (
    /\b(raises|raised|funding|financing|series [a-f]|seed round|venture funding|investment round)\b/.test(
      normalized,
    )
  ) {
    return "funding";
  }

  if (
    /\b(shuts down|shutdown|wind down|winding down|closes|closure|bankruptcy|ceases operations)\b/.test(
      normalized,
    )
  ) {
    return "shutdown";
  }

  if (
    /\b(launches|launched|unveils|releases|introduces|debuts|rolls out)\b/.test(
      normalized,
    )
  ) {
    return "product_launch";
  }

  if (
    /\b(expands|expansion|headquarters|opens office|new office|relocates|moves to|facility)\b/.test(
      normalized,
    )
  ) {
    return "expansion";
  }

  if (/\b(hiring|jobs|layoffs|cuts jobs|workforce)\b/.test(normalized)) {
    return "hiring_update";
  }

  if (
    /\b(award|awarded|wins|grant|sbir|sttr|recognized|named to|honored)\b/.test(
      normalized,
    )
  ) {
    return "award";
  }

  if (/\b(patent|patents)\b/.test(normalized)) {
    return "patent";
  }

  if (/\b(announces|announced|press release)\b/.test(normalized)) {
    return "other";
  }

  return "other";
}

function extractAmountUsd(text: string) {
  const match = text.match(
    /\$\s?([\d,.]+)\s?(billion|million|thousand|bn|m|k)?/i,
  );

  if (!match) {
    return null;
  }

  const amount = Number.parseFloat((match[1] ?? "").replaceAll(",", ""));
  const unit = match[2]?.toLowerCase();

  if (!Number.isFinite(amount)) {
    return null;
  }

  switch (unit) {
    case "billion":
    case "bn":
      return Math.round(amount * 1_000_000_000);
    case "million":
    case "m":
      return Math.round(amount * 1_000_000);
    case "thousand":
    case "k":
      return Math.round(amount * 1_000);
    default:
      return Math.round(amount);
  }
}

function scoreCandidate(input: {
  companyMentioned: boolean;
  domainMentioned: boolean;
  eventType: EventType;
  hasDate: boolean;
  providerScore: number;
}) {
  let score = 38;

  if (input.companyMentioned) {
    score += 24;
  }

  if (input.domainMentioned) {
    score += 18;
  }

  if (input.eventType !== "other") {
    score += 18;
  }

  if (input.hasDate) {
    score += 10;
  }

  if (input.providerScore > 0) {
    score += Math.min(10, Math.round(input.providerScore / 10));
  }

  return Math.max(0, Math.min(100, score));
}

function quoteName(name: string) {
  return `"${name.replaceAll('"', '\\"')}"`;
}

function dateToSqlDate(date: Date | null) {
  if (!date) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
