// oxlint-disable eslint/no-await-in-loop

import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  companyEvents,
  companySourceLinks,
  enrichmentEventCandidates,
  enrichmentQueries,
  enrichmentSourceCandidates,
  eventSources,
  sourceDocuments,
} from "@/server/db/schema";
import { classifyEvent, hashValue } from "./classify";
import { searchProvider } from "./providers";
import type {
  CompanyRow,
  EventCandidateValue,
  JobTotals,
  ProviderName,
  QueryJob,
  SearchResult,
} from "./types";

type DbTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];

export async function processJob(input: {
  runId: string;
  provider: ProviderName;
  maxResults: number;
  autoPromoteMin?: number;
  job: QueryJob;
}): Promise<JobTotals> {
  const db = getDb();
  const now = new Date();
  const [queryRow] = await db
    .insert(enrichmentQueries)
    .values({
      companyId: input.job.company.id,
      provider: input.provider,
      query: input.job.query,
      runId: input.runId,
      startedAt: now,
      status: "running",
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        enrichmentQueries.runId,
        enrichmentQueries.companyId,
        enrichmentQueries.provider,
        enrichmentQueries.query,
      ],
      set: {
        error: null,
        startedAt: now,
        status: "running",
        updatedAt: now,
      },
    })
    .returning({ id: enrichmentQueries.id });

  if (!queryRow) {
    throw new Error("Unable to create enrichment query.");
  }

  try {
    const results = await searchProvider(
      input.provider,
      input.job.query,
      input.maxResults,
    );
    const persisted = await persistResults({
      company: input.job.company,
      provider: input.provider,
      query: input.job.query,
      queryId: queryRow.id,
      results,
      runId: input.runId,
      ...(input.autoPromoteMin ? { autoPromoteMin: input.autoPromoteMin } : {}),
    });

    await db
      .update(enrichmentQueries)
      .set({
        completedAt: new Date(),
        resultCount: results.length,
        status: "completed",
        updatedAt: new Date(),
      })
      .where(eq(enrichmentQueries.id, queryRow.id));

    return persisted;
  } catch (error) {
    await db
      .update(enrichmentQueries)
      .set({
        completedAt: new Date(),
        error: String(error),
        status: "failed",
        updatedAt: new Date(),
      })
      .where(eq(enrichmentQueries.id, queryRow.id));

    return {
      eventCandidates: 0,
      failures: 1,
      promotedEvents: 0,
      sourceCandidates: 0,
    };
  }
}

async function persistResults(input: {
  runId: string;
  queryId: string;
  company: CompanyRow;
  provider: ProviderName;
  query: string;
  results: SearchResult[];
  autoPromoteMin?: number;
}): Promise<JobTotals> {
  const db = getDb();
  const totals: JobTotals = {
    eventCandidates: 0,
    failures: 0,
    promotedEvents: 0,
    sourceCandidates: 0,
  };

  await db.transaction(async (tx) => {
    for (const result of input.results) {
      const outcome = await persistResult({
        ...input,
        result,
        tx,
      });
      totals.sourceCandidates += outcome.sourceCandidates;
      totals.eventCandidates += outcome.eventCandidates;
      totals.promotedEvents += outcome.promotedEvents;
    }
  });

  return totals;
}

async function persistResult(input: {
  tx: DbTransaction;
  runId: string;
  queryId: string;
  company: CompanyRow;
  provider: ProviderName;
  query: string;
  result: SearchResult;
  autoPromoteMin?: number;
}): Promise<JobTotals> {
  const sourceDocumentId = await upsertSourceDocument(input);

  if (!sourceDocumentId) {
    return emptyTotals();
  }

  await input.tx
    .insert(companySourceLinks)
    .values({
      companyId: input.company.id,
      relation: "news_candidate",
      sourceDocumentId,
    })
    .onConflictDoNothing();

  const sourceCandidateId = await upsertSourceCandidate({
    ...input,
    sourceDocumentId,
  });

  if (!sourceCandidateId) {
    return emptyTotals();
  }

  const eventCandidate = classifyEvent(input.company, input.result);

  if (!eventCandidate) {
    return {
      ...emptyTotals(),
      sourceCandidates: 1,
    };
  }

  const eventCandidateId = await upsertEventCandidate({
    candidate: eventCandidate,
    company: input.company,
    runId: input.runId,
    sourceCandidateId,
    sourceDocumentId,
    tx: input.tx,
  });

  if (!eventCandidateId) {
    return {
      ...emptyTotals(),
      sourceCandidates: 1,
    };
  }

  const promoted =
    input.autoPromoteMin &&
    eventCandidate.confidenceScore >= input.autoPromoteMin
      ? await promoteEventCandidate({
          candidate: eventCandidate,
          candidateId: eventCandidateId,
          companyId: input.company.id,
          sourceDocumentId,
          tx: input.tx,
        })
      : null;

  return {
    eventCandidates: 1,
    failures: 0,
    promotedEvents: promoted ? 1 : 0,
    sourceCandidates: 1,
  };
}

async function upsertSourceDocument(input: {
  tx: DbTransaction;
  provider: ProviderName;
  query: string;
  result: SearchResult;
}) {
  const sourceHash = hashValue(`source:${input.result.canonicalUrl}`);
  const metadata = {
    canonicalUrl: input.result.canonicalUrl,
    provider: input.provider,
    query: input.query,
    rank: input.result.rank,
    snippet: input.result.snippet,
  };
  const [sourceDocument] = await input.tx
    .insert(sourceDocuments)
    .values({
      metadata,
      publishedAt: input.result.publishedAt,
      publisher: input.result.publisher,
      rawHash: sourceHash,
      sourceType: "news",
      title: input.result.title,
      updatedAt: new Date(),
      url: input.result.url,
    })
    .onConflictDoUpdate({
      target: sourceDocuments.rawHash,
      set: {
        metadata,
        publishedAt: input.result.publishedAt,
        publisher: input.result.publisher,
        retrievedAt: new Date(),
        title: input.result.title,
        updatedAt: new Date(),
        url: input.result.url,
      },
    })
    .returning({ id: sourceDocuments.id });

  return sourceDocument?.id ?? null;
}

async function upsertSourceCandidate(input: {
  tx: DbTransaction;
  runId: string;
  queryId: string;
  company: CompanyRow;
  provider: ProviderName;
  result: SearchResult;
  sourceDocumentId: string;
}) {
  const event = classifyEvent(input.company, input.result);
  const candidateScore = Math.max(
    input.result.score,
    event?.confidenceScore ?? 0,
  );
  const [sourceCandidate] = await input.tx
    .insert(enrichmentSourceCandidates)
    .values({
      canonicalUrl: input.result.canonicalUrl,
      companyId: input.company.id,
      provider: input.provider,
      publishedAt: input.result.publishedAt,
      publisher: input.result.publisher,
      queryId: input.queryId,
      rank: input.result.rank,
      rawPayload: input.result.rawPayload,
      runId: input.runId,
      score: candidateScore,
      snippet: input.result.snippet,
      sourceDocumentId: input.sourceDocumentId,
      title: input.result.title,
      updatedAt: new Date(),
      url: input.result.url,
    })
    .onConflictDoUpdate({
      target: [
        enrichmentSourceCandidates.companyId,
        enrichmentSourceCandidates.canonicalUrl,
        enrichmentSourceCandidates.provider,
      ],
      set: {
        publishedAt: input.result.publishedAt,
        publisher: input.result.publisher,
        queryId: input.queryId,
        rank: input.result.rank,
        rawPayload: input.result.rawPayload,
        runId: input.runId,
        score: candidateScore,
        snippet: input.result.snippet,
        sourceDocumentId: input.sourceDocumentId,
        title: input.result.title,
        updatedAt: new Date(),
        url: input.result.url,
      },
    })
    .returning({ id: enrichmentSourceCandidates.id });

  return sourceCandidate?.id ?? null;
}

async function upsertEventCandidate(input: {
  tx: DbTransaction;
  runId: string;
  company: CompanyRow;
  sourceCandidateId: string;
  sourceDocumentId: string;
  candidate: EventCandidateValue;
}) {
  const [eventCandidateRow] = await input.tx
    .insert(enrichmentEventCandidates)
    .values({
      ...input.candidate,
      companyId: input.company.id,
      extractionMethod: "heuristic:v1",
      runId: input.runId,
      sourceCandidateId: input.sourceCandidateId,
      sourceDocumentId: input.sourceDocumentId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: enrichmentEventCandidates.dedupeKey,
      set: {
        amountUsd: input.candidate.amountUsd,
        confidenceScore: sql`greatest(${enrichmentEventCandidates.confidenceScore}, excluded.confidence_score)`,
        datePrecision: input.candidate.datePrecision,
        eventDate: input.candidate.eventDate,
        payload: input.candidate.payload,
        proposedEventType: input.candidate.proposedEventType,
        runId: input.runId,
        sourceCandidateId: input.sourceCandidateId,
        sourceDocumentId: input.sourceDocumentId,
        summary: input.candidate.summary,
        title: input.candidate.title,
        updatedAt: new Date(),
      },
    })
    .returning({ id: enrichmentEventCandidates.id });

  return eventCandidateRow?.id ?? null;
}

async function promoteEventCandidate(input: {
  tx: DbTransaction;
  companyId: string;
  sourceDocumentId: string;
  candidateId: string;
  candidate: EventCandidateValue;
}) {
  const dateCondition = input.candidate.eventDate
    ? eq(companyEvents.eventDate, input.candidate.eventDate)
    : isNull(companyEvents.eventDate);
  const [existing] = await input.tx
    .select({ id: companyEvents.id })
    .from(companyEvents)
    .where(
      and(
        eq(companyEvents.companyId, input.companyId),
        eq(companyEvents.eventType, input.candidate.proposedEventType),
        dateCondition,
        eq(companyEvents.title, input.candidate.title),
      ),
    )
    .limit(1);

  const eventId =
    existing?.id ?? (await insertCompanyEvent(input.tx, input))?.id;

  if (!eventId) {
    return null;
  }

  await input.tx
    .insert(eventSources)
    .values({
      confidenceScore: input.candidate.confidenceScore,
      eventId,
      quote: input.candidate.summary,
      sourceDocumentId: input.sourceDocumentId,
    })
    .onConflictDoNothing();

  await input.tx
    .update(enrichmentEventCandidates)
    .set({
      promotedEventId: eventId,
      reviewStatus: "inserted",
      updatedAt: new Date(),
    })
    .where(eq(enrichmentEventCandidates.id, input.candidateId));

  return eventId;
}

async function insertCompanyEvent(
  tx: DbTransaction,
  input: {
    companyId: string;
    candidateId: string;
    candidate: EventCandidateValue;
  },
) {
  const [event] = await tx
    .insert(companyEvents)
    .values({
      amountUsd: input.candidate.amountUsd,
      companyId: input.companyId,
      confidenceScore: input.candidate.confidenceScore,
      eventDate: input.candidate.eventDate,
      eventType: input.candidate.proposedEventType,
      payload: {
        ...input.candidate.payload,
        enrichmentEventCandidateId: input.candidateId,
      },
      summary: input.candidate.summary,
      title: input.candidate.title,
      updatedAt: new Date(),
      verificationStatus: "pending",
    })
    .returning({ id: companyEvents.id });

  return event ?? null;
}

function emptyTotals(): JobTotals {
  return {
    eventCandidates: 0,
    failures: 0,
    promotedEvents: 0,
    sourceCandidates: 0,
  };
}
