import { eventTypeEnum } from "@/server/db/schema";

export type ProviderName = "serper" | "exa" | "google-news" | "gdelt";
export type QueryMode = "core" | "deep";
export type EventType = (typeof eventTypeEnum.enumValues)[number];

export type CompanyRow = {
  id: string;
  slug: string;
  name: string;
  websiteUrl: string | null;
  normalizedWebsiteDomain: string | null;
  yearFounded: number | null;
};

export type CliOptions = {
  provider?: ProviderName;
  limit?: number;
  offset: number;
  concurrency?: number;
  maxResults: number;
  queryMode: QueryMode;
  slugs: string[];
  dryRun: boolean;
  autoPromoteMin?: number;
};

export type SearchResult = {
  url: string;
  canonicalUrl: string;
  title: string | null;
  publisher: string | null;
  snippet: string | null;
  publishedAt: Date | null;
  rank: number;
  score: number;
  rawPayload: Record<string, unknown>;
};

export type QueryJob = {
  company: CompanyRow;
  query: string;
};

export type EventCandidateValue = {
  proposedEventType: EventType;
  eventDate: string | null;
  datePrecision: string;
  title: string;
  summary: string | null;
  amountUsd: number | null;
  confidenceScore: number;
  dedupeKey: string;
  payload: Record<string, unknown>;
};

export type JobTotals = {
  sourceCandidates: number;
  eventCandidates: number;
  promotedEvents: number;
  failures: number;
};

export const DEFAULT_MAX_RESULTS = 8;
