// oxlint-disable eslint/no-await-in-loop

import type { ProviderName, SearchResult } from "./types";

const TRACKING_PARAMS = new Set([
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "ref",
  "utm_campaign",
  "utm_content",
  "utm_medium",
  "utm_source",
  "utm_term",
]);

export async function searchProvider(
  provider: ProviderName,
  query: string,
  maxResults: number,
) {
  switch (provider) {
    case "serper":
      return searchSerper(query, maxResults);
    case "exa":
      return searchExa(query, maxResults);
    case "google-news":
      return searchGoogleNews(query, maxResults);
    case "gdelt":
      return searchGdelt(query, maxResults);
    default:
      throw new Error("Unsupported provider.");
  }
}

async function searchGoogleNews(query: string, maxResults: number) {
  const params = new URLSearchParams({
    ceid: "US:en",
    gl: "US",
    hl: "en-US",
    q: query,
  });
  const xml = await fetchText(
    `https://news.google.com/rss/search?${params.toString()}`,
    { method: "GET" },
  );

  return readRssItems(xml)
    .slice(0, maxResults)
    .flatMap((item, index) =>
      normalizeResult({
        publishedAt: parsePublishedAt(item.pubDate),
        publisher: item.source ?? null,
        rank: index + 1,
        rawPayload: item,
        score: 0,
        snippet: item.description ?? null,
        title: item.title ?? null,
        url: item.link ?? null,
      }),
    );
}

async function searchSerper(query: string, maxResults: number) {
  const apiKey = process.env.SERPER_API_KEY;

  if (!apiKey) {
    throw new Error("SERPER_API_KEY is required for --provider=serper.");
  }

  const payload = await fetchJson("https://google.serper.dev/news", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": apiKey,
    },
    body: JSON.stringify({
      gl: "us",
      hl: "en",
      num: maxResults,
      q: query,
    }),
  });

  return readRecordArray(payload, "news").flatMap((item, index) =>
    normalizeResult({
      publishedAt: parsePublishedAt(item.date),
      publisher: readString(item.source),
      rank: index + 1,
      rawPayload: item,
      score: 0,
      snippet: readString(item.snippet),
      title: readString(item.title),
      url: readString(item.link),
    }),
  );
}

async function searchExa(query: string, maxResults: number) {
  const apiKey = process.env.EXA_API_KEY;

  if (!apiKey) {
    throw new Error("EXA_API_KEY is required for --provider=exa.");
  }

  const payload = await fetchJson("https://api.exa.ai/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      category: "news",
      contents: {
        highlights: true,
      },
      numResults: maxResults,
      query,
      type: "fast",
    }),
  });

  return readRecordArray(payload, "results").flatMap((item, index) =>
    normalizeResult({
      publishedAt: parsePublishedAt(item.publishedDate),
      publisher: readString(item.author),
      rank: index + 1,
      rawPayload: item,
      score: normalizeProviderScore(item.score),
      snippet: readHighlights(item.highlights),
      title: readString(item.title),
      url: readString(item.url),
    }),
  );
}

async function searchGdelt(query: string, maxResults: number) {
  const params = new URLSearchParams({
    format: "json",
    maxrecords: String(Math.min(maxResults, 20)),
    mode: "ArtList",
    query: toGdeltQuery(query),
    sort: "HybridRel",
  });
  const payload = await fetchJson(
    `https://api.gdeltproject.org/api/v2/doc/doc?${params.toString()}`,
    {
      method: "GET",
    },
  );

  return readRecordArray(payload, "articles").flatMap((item, index) =>
    normalizeResult({
      publishedAt: parseGdeltSeenDate(item.seendate),
      publisher: readString(item.sourceCountry) ?? readString(item.domain),
      rank: index + 1,
      rawPayload: item,
      score: 0,
      snippet: readString(item.seendate),
      title: readString(item.title),
      url: readString(item.url),
    }),
  );
}

async function fetchText(
  url: string,
  init: RequestInit,
  retries = 3,
): Promise<string> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`${response.status} ${response.statusText}: ${body}`);
      }

      return response.text();
    } catch (error) {
      lastError = error;

      if (attempt === retries) {
        break;
      }

      await sleep(500 * 2 ** attempt);
    }
  }

  throw lastError;
}

async function fetchJson(
  url: string,
  init: RequestInit,
  retries = 3,
): Promise<unknown> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`${response.status} ${response.statusText}: ${body}`);
      }

      return response.json() as Promise<unknown>;
    } catch (error) {
      lastError = error;

      if (attempt === retries) {
        break;
      }

      await sleep(500 * 2 ** attempt);
    }
  }

  throw lastError;
}

function toGdeltQuery(query: string) {
  const [firstClause] = query.split(" OR ", 1);

  return firstClause?.trim() || query;
}

function canonicalizeUrl(url: string) {
  try {
    const parsed = new URL(url);
    parsed.hash = "";

    for (const param of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_PARAMS.has(param.toLowerCase())) {
        parsed.searchParams.delete(param);
      }
    }

    parsed.hostname = parsed.hostname.toLowerCase();

    if (parsed.pathname !== "/") {
      parsed.pathname = parsed.pathname.replace(/\/+$/, "");
    }

    return parsed.toString();
  } catch {
    return url.trim();
  }
}

function parsePublishedAt(value: unknown) {
  if (!value || typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  const direct = new Date(trimmed);

  if (!Number.isNaN(direct.getTime())) {
    return direct;
  }

  const relative = trimmed.match(
    /^(\d+)\s+(minute|hour|day|week|month|year)s?\s+ago$/i,
  );

  if (!relative) {
    return null;
  }

  const amount = Number.parseInt(relative[1] ?? "", 10);
  const unit = relative[2]?.toLowerCase();
  const date = new Date();

  switch (unit) {
    case "minute":
      date.setMinutes(date.getMinutes() - amount);
      break;
    case "hour":
      date.setHours(date.getHours() - amount);
      break;
    case "day":
      date.setDate(date.getDate() - amount);
      break;
    case "week":
      date.setDate(date.getDate() - amount * 7);
      break;
    case "month":
      date.setMonth(date.getMonth() - amount);
      break;
    case "year":
      date.setFullYear(date.getFullYear() - amount);
      break;
    default:
      break;
  }

  return date;
}

function parseGdeltSeenDate(value: unknown) {
  const raw = readString(value);

  if (!raw) {
    return null;
  }

  const match = raw.match(
    /^(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?(\d{2})?Z?$/,
  );

  if (!match) {
    return parsePublishedAt(raw);
  }

  const [, year, month, day, hour = "00", minute = "00", second = "00"] = match;

  return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
}

function normalizeResult(input: {
  url: string | null;
  title: string | null;
  publisher: string | null;
  snippet: string | null;
  publishedAt: Date | null;
  rank: number;
  score: number;
  rawPayload: Record<string, unknown>;
}): SearchResult[] {
  if (!input.url) {
    return [];
  }

  const url = input.url;

  return [
    {
      ...input,
      canonicalUrl: canonicalizeUrl(url),
      url,
    },
  ];
}

function readRecordArray(payload: unknown, key: string) {
  if (!isRecord(payload)) {
    return [];
  }

  const value = payload[key];

  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isRecord);
}

function readRssItems(xml: string) {
  const items: Record<string, string | null>[] = [];
  const itemPattern = /<item>([\s\S]*?)<\/item>/g;
  let match = itemPattern.exec(xml);

  while (match) {
    const itemXml = match[1] ?? "";
    items.push({
      description: stripTags(readTag(itemXml, "description")),
      itemXml,
      link: readTag(itemXml, "link"),
      pubDate: readTag(itemXml, "pubDate"),
      source: readTag(itemXml, "source"),
      title: readTag(itemXml, "title"),
    });
    match = itemPattern.exec(xml);
  }

  return items;
}

function readTag(xml: string, tagName: string) {
  const escaped = tagName.replaceAll(/[^a-zA-Z0-9_-]/g, "");
  const pattern = new RegExp(
    `<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`,
  );
  const value = pattern.exec(xml)?.[1];

  return value ? decodeXml(value) : null;
}

function stripTags(value: string | null) {
  if (!value) {
    return null;
  }

  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeXml(value: string) {
  return value
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/m, "$1")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/&#(\d+);/g, (_match, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10)),
    )
    .replace(/&#x([a-fA-F0-9]+);/g, (_match, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .trim();
}

function readHighlights(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const highlights = value.filter(
    (item): item is string => typeof item === "string" && item.trim() !== "",
  );

  return highlights.length > 0 ? highlights.join(" ") : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeProviderScore(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(value <= 1 ? value * 100 : value)),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
