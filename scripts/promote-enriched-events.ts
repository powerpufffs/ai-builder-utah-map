import "dotenv/config";
import { getDbPool } from "@/server/db/client";

// oxlint-disable eslint/no-await-in-loop

const EVENT_WINDOW_DAYS = 7;

type Candidate = {
  id: string;
  companyId: string;
  sourceDocumentId: string;
  proposedEventType: string;
  eventDate: string | null;
  title: string;
  summary: string | null;
  amountUsd: string | null;
  confidenceScore: number;
  datePrecision: string;
  extractionMethod: string;
  payload: Record<string, unknown> | null;
};

type CanonicalGroup = {
  key: string;
  eventType: string;
  eventDate: string | null;
  title: string;
  summary: string | null;
  amountUsd: string | null;
  confidenceScore: number;
  candidates: Candidate[];
};

function parseArgs(argv: string[]) {
  const options = {
    autoApprove: false,
    limit: 50,
    minConfidence: 90,
    slugs: [] as string[],
  };

  for (const arg of argv) {
    if (arg === "--auto-approve") {
      options.autoApprove = true;
      continue;
    }

    const [key = "", value] = arg.split("=", 2);

    if (!value) {
      continue;
    }

    if (key === "--slug" || key === "--slugs" || key === "--companies") {
      options.slugs.push(...value.split(",").map((slug) => slug.trim()));
    }

    if (key === "--limit") {
      options.limit = Number.parseInt(value, 10) || options.limit;
    }

    if (key === "--min-confidence") {
      options.minConfidence =
        Number.parseInt(value, 10) || options.minConfidence;
    }
  }

  return options;
}

function normalizeTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/\$ ?(\d+(?:\.\d+)?)\s?(million|m)\b/g, "$$$1m")
    .replace(/\$ ?(\d+(?:\.\d+)?)\s?(billion|bn)\b/g, "$$$1b")
    .replace(/\bseries\s+([a-f])\b/g, "series $1")
    .replace(
      /\b(update|correcting and replacing|pr newswire|business wire|globenewswire|techbuzz news|the saas news|lawsites)\b/g,
      " ",
    )
    .replace(/[^a-z0-9$]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function dateBucket(date: string | null) {
  if (!date) {
    return "unknown-date";
  }

  const parsed = new Date(`${date}T12:00:00Z`);
  const day = Math.floor(parsed.getTime() / 86_400_000);

  return String(Math.floor(day / EVENT_WINDOW_DAYS));
}

function amountKey(candidate: Candidate) {
  if (candidate.amountUsd) {
    return candidate.amountUsd;
  }

  const match = candidate.title.match(
    /\$ ?(\d+(?:\.\d+)?)\s?(billion|million|bn|m)\b/i,
  );

  if (!match) {
    return "";
  }

  const amount = match[1];
  const unit = match[2]?.toLowerCase().startsWith("b") ? "b" : "m";

  return `${amount}${unit}`;
}

function groupKey(candidate: Candidate) {
  const normalizedTitle = normalizeTitle(candidate.title);
  const amount = amountKey(candidate);

  if (candidate.proposedEventType === "funding" && amount) {
    return [
      candidate.companyId,
      candidate.proposedEventType,
      dateBucket(candidate.eventDate),
      amount,
    ].join("|");
  }

  return [
    candidate.companyId,
    candidate.proposedEventType,
    dateBucket(candidate.eventDate),
    normalizedTitle.slice(0, 64),
  ].join("|");
}

function canonicalizeGroup(
  key: string,
  candidates: Candidate[],
): CanonicalGroup {
  const sorted = candidates.toSorted((a, b) => {
    const confidenceDelta = b.confidenceScore - a.confidenceScore;

    if (confidenceDelta !== 0) {
      return confidenceDelta;
    }

    return (b.eventDate ?? "").localeCompare(a.eventDate ?? "");
  });
  const keeper = sorted[0];

  if (!keeper) {
    throw new Error("Cannot canonicalize an empty candidate group.");
  }

  return {
    amountUsd: keeper.amountUsd,
    candidates: sorted,
    confidenceScore: Math.max(
      ...sorted.map((candidate) => candidate.confidenceScore),
    ),
    eventDate: keeper.eventDate,
    eventType: keeper.proposedEventType,
    key,
    summary:
      sorted.length > 1
        ? `${keeper.summary ?? keeper.title} Multiple source documents are attached.`
        : keeper.summary,
    title: canonicalTitle(keeper),
  };
}

function canonicalTitle(keeper: Candidate) {
  const amount = amountKey(keeper);

  if (keeper.proposedEventType === "funding" && amount) {
    const prettyAmount = formatAmount(amount);

    return `${extractCompanyName(keeper.title)} raises ${prettyAmount}`;
  }

  return keeper.title;
}

function formatAmount(amount: string) {
  if (amount.endsWith("b") || amount.endsWith("m")) {
    return amount.endsWith("b")
      ? `$${amount.slice(0, -1)}B`
      : `$${amount.slice(0, -1)}M`;
  }

  const numericAmount = Number.parseInt(amount, 10);

  if (!Number.isFinite(numericAmount)) {
    return `$${amount}`;
  }

  if (numericAmount >= 1_000_000_000) {
    return `$${(numericAmount / 1_000_000_000).toLocaleString("en", {
      maximumFractionDigits: 1,
    })}B`;
  }

  if (numericAmount >= 1_000_000) {
    return `$${(numericAmount / 1_000_000).toLocaleString("en", {
      maximumFractionDigits: 1,
    })}M`;
  }

  return `$${numericAmount.toLocaleString()}`;
}

function extractCompanyName(title: string) {
  return (
    title.split(/\s+raises\s+/i)[0]?.replace(/^[^a-zA-Z0-9]+/, "") ?? "Company"
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const pool = getDbPool();
  const candidates = await pool.query<Candidate>(
    `
      select
        e.id,
        e.company_id as "companyId",
        e.source_document_id as "sourceDocumentId",
        e.proposed_event_type as "proposedEventType",
        e.event_date::text as "eventDate",
        e.title,
        e.summary,
        e.amount_usd::text as "amountUsd",
        e.confidence_score as "confidenceScore",
        e.date_precision as "datePrecision",
        e.extraction_method as "extractionMethod",
        e.payload
      from enrichment_event_candidates e
      join companies c on c.id = e.company_id
      where e.confidence_score >= $1
        and e.proposed_event_type <> 'other'
        and e.source_document_id is not null
        and e.promoted_event_id is null
        and e.review_status = 'candidate'
        and ($2::text[] is null or c.slug = any($2::text[]))
      order by c.name, e.event_date desc nulls last, e.confidence_score desc
      limit $3
    `,
    [
      options.minConfidence,
      options.slugs.length > 0 ? options.slugs : null,
      options.limit,
    ],
  );
  const groups = new Map<string, Candidate[]>();

  for (const candidate of candidates.rows) {
    const key = groupKey(candidate);
    groups.set(key, [...(groups.get(key) ?? []), candidate]);
  }

  const canonicalGroups = [...groups.entries()].map(([key, group]) =>
    canonicalizeGroup(key, group),
  );

  if (!options.autoApprove) {
    process.stdout.write(
      `${JSON.stringify(
        canonicalGroups.map((group) => ({
          date: group.eventDate,
          eventType: group.eventType,
          sources: group.candidates.length,
          title: group.title,
        })),
        null,
        2,
      )}\n`,
    );
    return;
  }

  await pool.query("begin");

  try {
    for (const group of canonicalGroups) {
      const inserted = await pool.query<{ id: string }>(
        `
          insert into company_events (
            company_id,
            event_type,
            event_date,
            title,
            summary,
            amount_usd,
            confidence_score,
            verification_status,
            payload,
            updated_at
          )
          values (
            $1::uuid,
            $2,
            $3::date,
            $4,
            $5,
            $6::bigint,
            $7,
            'pending',
            jsonb_build_object('enrichmentDedupeKey', $8::text, 'enrichmentCandidateIds', $9::uuid[]),
            now()
          )
          on conflict do nothing
          returning id
        `,
        [
          group.candidates[0]?.companyId,
          group.eventType,
          group.eventDate,
          group.title,
          group.summary,
          group.amountUsd,
          group.confidenceScore,
          group.key,
          group.candidates.map((candidate) => candidate.id),
        ],
      );
      const eventId = inserted.rows[0]?.id;

      if (!eventId) {
        continue;
      }

      for (const candidate of group.candidates) {
        await pool.query(
          `
            insert into event_sources (event_id, source_document_id, quote, confidence_score)
            values ($1::uuid, $2::uuid, $3, $4)
            on conflict do nothing
          `,
          [
            eventId,
            candidate.sourceDocumentId,
            candidate.summary,
            candidate.confidenceScore,
          ],
        );
      }

      await pool.query(
        `
          update enrichment_event_candidates
          set promoted_event_id = $1::uuid,
              review_status = 'inserted',
              updated_at = now()
          where id = any($2::uuid[])
        `,
        [eventId, group.candidates.map((candidate) => candidate.id)],
      );
    }

    await pool.query("commit");
  } catch (error) {
    await pool.query("rollback");
    throw error;
  }

  process.stdout.write(
    `${JSON.stringify(
      canonicalGroups.map((group) => ({
        date: group.eventDate,
        eventType: group.eventType,
        sources: group.candidates.length,
        title: group.title,
      })),
      null,
      2,
    )}\n`,
  );
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getDbPool().end();
  });
