// oxlint-disable eslint/max-lines
// oxlint-disable eslint/no-await-in-loop
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "csv-parse/sync";

const DEFAULT_CSV_PATH = "data/seed/map-data-builder-day.csv";
const YEAR_COLUMN = "Year Founded";
const SOURCE_COLUMN = "Year Founded Source";
const CONFIDENCE_COLUMN = "Year Founded Confidence";
const EVIDENCE_COLUMN = "Year Founded Evidence";
const CURRENT_YEAR = 2026;

const userAgent =
  "Mozilla/5.0 (compatible; UtahStartupMap/1.0; +https://startup.utah.gov)";

type CsvRow = Record<string, string | undefined>;

type Options = {
  curatedOnly: boolean;
  csvPath: string;
  dryRun: boolean;
  refresh: boolean;
  limit: number | null;
  delayMs: number;
};

type CompanyProfile = {
  name: string;
  domain: string | null;
  websiteUrl: string | null;
  stage: string | null;
  employeeBand: string | null;
};

type SearchResult = {
  title: string;
  url: string;
  snippet: string;
  facts: string[];
};

type Candidate = {
  year: number;
  confidence: string;
  source: string;
  evidence: string;
  score: number;
};

type EnrichmentResult = {
  year: number;
  confidence: string;
  source: string;
  evidence: string;
};

type CompanyRowEntry = {
  index: number;
  profile: CompanyProfile;
  row: CsvRow;
};

type RdapEvent = {
  eventAction: string | undefined;
  eventDate: string | undefined;
};

const curatedFoundingYears = new Map<string, EnrichmentResult>([
  [
    "adminify.ai",
    {
      confidence: "sourced-high",
      evidence:
        "Adminify's official company history lists 2023 as the year Adminify was founded.",
      source: "https://adminify.ai/about",
      year: 2023,
    },
  ],
  [
    "alianza.com",
    {
      confidence: "sourced-high",
      evidence:
        "Alianza says it was founded in 2009 and is headquartered in Pleasant Grove, Utah.",
      source: "https://www.alianza.com/about-us/",
      year: 2009,
    },
  ],
  [
    "award.co",
    {
      confidence: "sourced-high",
      evidence:
        "Awardco says cousins Steve and Mike Sonnenberg founded Awardco in 2015.",
      source: "https://www.awardco.com/about-us",
      year: 2015,
    },
  ],
  [
    "avy.ai",
    {
      confidence: "estimated-domain",
      evidence:
        "No direct Utah founding-year source found; RDAP lists the avy.ai domain registration in 2020.",
      source: "https://rdap.org/domain/avy.ai",
      year: 2020,
    },
  ],
  [
    "awsm.com",
    {
      confidence: "sourced-high",
      evidence:
        "Crunchbase lists Awsm as founded in 2021 in Salt Lake City, Utah.",
      source: "https://www.crunchbase.com/organization/awsm-fc95",
      year: 2021,
    },
  ],
  [
    "baconwork.com",
    {
      confidence: "sourced-high",
      evidence:
        "TechBuzz's Bacon profile lists Date Founded as 2018 for the Provo gig-work app.",
      source: "https://www.techbuzznews.com/bacon/",
      year: 2018,
    },
  ],
  [
    "bookclub.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists BookClub as founded in 2020 and based in Alpine, Utah.",
      source: "https://www.cbinsights.com/company/bookclub",
      year: 2020,
    },
  ],
  [
    "carboninsurance.co",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists Oka as founded in 2023 and based in Park City, Utah.",
      source: "https://www.cbinsights.com/company/oka-1",
      year: 2023,
    },
  ],
  [
    "cupbop.com",
    {
      confidence: "sourced-high",
      evidence:
        "QSR Magazine reports Cupbop was founded in 2013 by Junghun Song.",
      source:
        "https://www.qsrmagazine.com/growth/shark-tank-alum-cupbop-looks-to-national-stage/",
      year: 2013,
    },
  ],
  [
    "doraihome.com",
    {
      confidence: "sourced-high",
      evidence: "Dorai Home's LinkedIn profile lists Founded as 2018.",
      source: "https://www.linkedin.com/company/dorai-home",
      year: 2018,
    },
  ],
  [
    "distro.io",
    {
      confidence: "sourced-high",
      evidence: "Distro's LinkedIn profile lists Founded as 2021.",
      source: "https://www.linkedin.com/company/distroio",
      year: 2021,
    },
  ],
  [
    "emberhome.com",
    {
      confidence: "sourced-high",
      evidence:
        "Ember's company history lists May 2021 as the founding of Ember.",
      source:
        "https://emberhome.com/about?city=St.+George%2C+Utah&orderby=date",
      year: 2021,
    },
  ],
  [
    "getelements.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists Elements as founded in 2020 and based in South Jordan, Utah.",
      source: "https://www.cbinsights.com/company/elements-4",
      year: 2020,
    },
  ],
  [
    "getparallel.com",
    {
      confidence: "sourced-high",
      evidence:
        "Frazier VC lists Parallel's headquarters as Lehi, Utah and founded year as 2023.",
      source: "https://www.frazier.vc/post/parallel",
      year: 2023,
    },
  ],
  [
    "getredo.com",
    {
      confidence: "sourced-high",
      evidence:
        "A Utah technology profile describes Redo as founded in Utah in 2022.",
      source: "https://startupintros.com/orgs/redo",
      year: 2022,
    },
  ],
  [
    "goblueeye.com",
    {
      confidence: "sourced-high",
      evidence: "Blue Eye's LinkedIn profile lists Founded as 2012.",
      source: "https://www.linkedin.com/company/go-blue-eye",
      year: 2012,
    },
  ],
  [
    "godonde.com",
    {
      confidence: "sourced-medium",
      evidence:
        "Owler's Dónde profile lists the Utah travel-benefit company with a 2020 founding year.",
      source: "https://www.owler.com/company/godonde",
      year: 2020,
    },
  ],
  [
    "gosolo.io",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists SOLO as founded in 2018 and based in Lehi, Utah.",
      source: "https://www.cbinsights.com/company/solo-4",
      year: 2018,
    },
  ],
  [
    "getroster.com",
    {
      confidence: "sourced-high",
      evidence: "Roster's LinkedIn profile lists Founded as 2016.",
      source: "https://www.linkedin.com/company/getroster",
      year: 2016,
    },
  ],
  [
    "guardiq.com",
    {
      confidence: "estimated-stage",
      evidence:
        "No direct founding-year source found; estimated from pre-seed status and public Guard IQ/SwitchBase activity in 2024-2025.",
      source: "https://www.linkedin.com/company/guard-iq",
      year: 2024,
    },
  ],
  [
    "jobwise.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists JobWise as founded in 2014 and based in Lehi, Utah.",
      source: "https://www.cbinsights.com/company/jobwisecom",
      year: 2014,
    },
  ],
  [
    "leewayhq.com",
    {
      confidence: "sourced-medium",
      evidence: "F6S lists Leeway as founded in 2019.",
      source: "https://www.f6s.com/company/leeway",
      year: 2019,
    },
  ],
  [
    "lucid.co",
    {
      confidence: "sourced-high",
      evidence:
        "Lucid says Ben Dilts and Karl Sun co-founded Lucid Software in 2010.",
      source: "https://lucid.co/about",
      year: 2010,
    },
  ],
  [
    "mindless.org",
    {
      confidence: "estimated-stage",
      evidence:
        "No direct founding-year source found; estimated from official 2025 public launch/legal materials and pre-seed status.",
      source: "https://mindless.org/our-story/",
      year: 2025,
    },
  ],
  [
    "monovo.care",
    {
      confidence: "sourced-high",
      evidence: "Monovo's official story says it was founded in 2015.",
      source: "https://monovo.care/about",
      year: 2015,
    },
  ],
  [
    "mx.com",
    {
      confidence: "sourced-high",
      evidence:
        "MX says Ryan Caldwell started MoneyDesktop, the foundation of MX, in 2010.",
      source: "https://www.mx.com/blog/founders-day/",
      year: 2010,
    },
  ],
  [
    "nodalpower.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists Nodal Power as founded in 2021 and based in Salt Lake City, Utah.",
      source: "https://www.cbinsights.com/company/nodal-power",
      year: 2021,
    },
  ],
  [
    "nodalpowersystems.com",
    {
      confidence: "sourced-high",
      evidence:
        "Nodal Power Systems is treated as the Nodal Power profile; CB Insights lists Nodal Power as founded in 2021.",
      source: "https://www.cbinsights.com/company/nodal-power",
      year: 2021,
    },
  ],
  [
    "nomyx.io",
    {
      confidence: "sourced-high",
      evidence: "Built In lists Nomyx with Year Founded as 2021.",
      source: "https://builtin.com/company/nomyx",
      year: 2021,
    },
  ],
  [
    "olumo.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists Olumo as founded in 2020 and based in Lehi, Utah.",
      source: "https://www.cbinsights.com/company/olumo",
      year: 2020,
    },
  ],
  [
    "pageport.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists Pageport as founded in 2023 and based in American Fork, Utah.",
      source: "https://www.cbinsights.com/company/pageport",
      year: 2023,
    },
  ],
  [
    "paykeeper.com",
    {
      confidence: "sourced-high",
      evidence:
        "CB Insights lists PayKeeper as founded in 2022 and based in South Jordan, Utah.",
      source: "https://www.cbinsights.com/company/paykeeper",
      year: 2022,
    },
  ],
  [
    "pestiq.webflow.io",
    {
      confidence: "estimated-stage",
      evidence:
        "No direct founding-year source found for Driven/PestIQ; estimated from seed status and small-team profile.",
      source: "educated estimate from seed stage/employee band",
      year: 2022,
    },
  ],
  [
    "pura.com",
    {
      confidence: "sourced-high",
      evidence:
        "The Company Check lists Pura as founded in 2014 in Pleasant Grove, Utah.",
      source:
        "https://www.thecompanycheck.com/company/b/pura/8gmagmbaxometbsho",
      year: 2014,
    },
  ],
  [
    "powerbx.com",
    {
      confidence: "sourced-high",
      evidence:
        "Crunchbase lists PowerBx as founded in 2014 and based in Salt Lake City, Utah.",
      source: "https://www.crunchbase.com/organization/powerbx",
      year: 2014,
    },
  ],
  [
    "rasa-legal.com",
    {
      confidence: "sourced-high",
      evidence:
        "Rasa's official milestones say it opened its doors on February 10, 2022.",
      source: "https://www.rasa-legal.com/about/",
      year: 2022,
    },
  ],
  [
    "sabx.com",
    {
      confidence: "sourced-high",
      evidence: "SABX's LinkedIn profile lists Founded as 2018.",
      source: "https://www.linkedin.com/company/sabx",
      year: 2018,
    },
  ],
  [
    "salesrabbit.com",
    {
      confidence: "sourced-high",
      evidence:
        "Craft lists SalesRabbit as founded in 2013 with headquarters in Lehi, Utah.",
      source: "https://craft.co/salesrabbit",
      year: 2013,
    },
  ],
  [
    "signalhero.io",
    {
      confidence: "sourced-medium",
      evidence:
        "The Company Check lists SignalHero as founded in 2024 in Salt Lake City.",
      source:
        "https://www.thecompanycheck.com/company/b/signalhero/506ffdeaf77b4974b",
      year: 2024,
    },
  ],
  [
    "streamos.io",
    {
      confidence: "sourced-medium",
      evidence:
        "F6S lists Stream Financial Technology Corporation as founded in 2022.",
      source:
        "https://www.f6s.com/company/stream-financial-technology-corporation",
      year: 2022,
    },
  ],
  [
    "swellcx.com",
    {
      confidence: "sourced-high",
      evidence:
        "Swell's official AI information page says Swell was founded in 2016 and headquartered in Holladay, Utah.",
      source: "https://www.swellcx.com/official-ai-information-page",
      year: 2016,
    },
  ],
  [
    "trinsic.id",
    {
      confidence: "sourced-high",
      evidence:
        "BounceWatch lists Trinsic as founded in 2019 and located in Salt Lake City.",
      source: "https://bouncewatch.com/company/trinsic",
      year: 2019,
    },
  ],
  [
    "tryroger.com",
    {
      confidence: "sourced-high",
      evidence:
        "BuiltWorlds lists Roger with established year 2021 and headquarters in Utah.",
      source: "https://builtworlds.com/companies/roger/",
      year: 2021,
    },
  ],
  [
    "upkid.com",
    {
      confidence: "estimated-stage",
      evidence:
        "No direct founding-year source found; estimated from seed status, current Utah/Arizona footprint, and public Upkid profile.",
      source: "https://www.upkid.com/about-us",
      year: 2022,
    },
  ],
]);

function parseArgs(argv: string[]): Options {
  const options: Options = {
    csvPath: DEFAULT_CSV_PATH,
    curatedOnly: false,
    delayMs: 450,
    dryRun: false,
    limit: null,
    refresh: false,
  };

  for (const arg of argv) {
    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }

    if (arg === "--refresh") {
      options.refresh = true;
      continue;
    }

    if (arg === "--curated-only") {
      options.curatedOnly = true;
      continue;
    }

    const [key = "", value = ""] = arg.split("=", 2);

    if (!key.startsWith("--") || !value) {
      continue;
    }

    if (key === "--csv") {
      options.csvPath = value;
      continue;
    }

    if (key === "--limit") {
      options.limit = positiveInt(value) ?? null;
      continue;
    }

    if (key === "--delay-ms") {
      options.delayMs = positiveInt(value) ?? options.delayMs;
    }
  }

  return options;
}

function positiveInt(value: string) {
  const parsed = Number.parseInt(value, 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clean(value: string | undefined) {
  const trimmed = value?.replace(/\s+/g, " ").trim();

  return trimmed ? trimmed : null;
}

function valueFor(row: CsvRow, columnName: string) {
  const key = Object.keys(row).find((candidate) => {
    return candidate.trim().toLowerCase() === columnName.toLowerCase();
  });

  return key ? clean(row[key]) : null;
}

function withValues(
  row: CsvRow,
  values: [columnName: string, value: string][],
) {
  const next: CsvRow = { ...row };

  for (const [columnName, value] of values) {
    const key =
      Object.keys(row).find((candidate) => candidate.trim() === columnName) ??
      columnName;
    next[key] = value;
  }

  return next;
}

function csvHeaders(csvText: string) {
  const [headers] = parse(csvText, {
    bom: true,
    from_line: 1,
    to_line: 1,
  });

  return headers ?? [];
}

function csvRows(csvText: string) {
  const parsed: unknown = parse(csvText, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
  });

  if (!Array.isArray(parsed)) {
    throw new Error("Expected CSV parser to return an array of rows.");
  }

  return parsed.map((row, index) => csvRow(row, index));
}

function csvRow(value: unknown, index: number): CsvRow {
  if (!isRecord(value)) {
    throw new Error(`Expected CSV row ${index + 1} to be an object.`);
  }

  const row: CsvRow = {};

  for (const [key, cell] of Object.entries(value)) {
    row[key] = csvCell(cell, index);
  }

  return row;
}

function csvCell(value: unknown, index: number) {
  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }

  throw new Error(`Expected CSV row ${index + 1} cells to be scalar values.`);
}

function withEnrichmentHeaders(headers: string[]) {
  const additions = [
    YEAR_COLUMN,
    CONFIDENCE_COLUMN,
    SOURCE_COLUMN,
    EVIDENCE_COLUMN,
  ];
  const existing = new Set(headers.map((header) => header.trim()));

  return [...headers, ...additions.filter((header) => !existing.has(header))];
}

function quoteCsv(value: string | undefined) {
  const normalized = value ?? "";

  if (!/[",\n\r]/.test(normalized)) {
    return normalized;
  }

  return `"${normalized.replaceAll('"', '""')}"`;
}

function stringifyCsv(headers: string[], rows: CsvRow[]) {
  return [
    headers.map(quoteCsv).join(","),
    ...rows.map((row) =>
      headers.map((header) => quoteCsv(row[header])).join(","),
    ),
    "",
  ].join("\n");
}

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function nameTokens(value: string) {
  const ignored = new Set([
    "ai",
    "app",
    "bio",
    "health",
    "inc",
    "labs",
    "llc",
    "systems",
    "technologies",
    "technology",
  ]);

  return normalizeName(value)
    .split(" ")
    .filter((token) => token.length >= 3 && !ignored.has(token));
}

function firstWebsiteUrl(value: string | null) {
  if (!value) {
    return null;
  }

  const urlMatch = value.match(/https?:\/\/[^\s|,]+/i);
  const candidate = urlMatch?.[0] ?? value.split("|")[0]?.split(/\s+/).at(-1);

  if (!candidate) {
    return null;
  }

  const withProtocol = /^https?:\/\//i.test(candidate)
    ? candidate
    : `https://${candidate}`;

  try {
    const url = new URL(withProtocol);
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function domainFromWebsite(value: string | null) {
  const websiteUrl = firstWebsiteUrl(value);

  if (!websiteUrl) {
    return null;
  }

  try {
    return new URL(websiteUrl).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function profileFor(row: CsvRow): CompanyProfile | null {
  const name = valueFor(row, "Startup Name");

  if (!name) {
    return null;
  }

  const website = valueFor(row, "Website");

  return {
    domain: domainFromWebsite(website),
    employeeBand: valueFor(row, "# of Employees"),
    name,
    stage: valueFor(row, "Stage"),
    websiteUrl: firstWebsiteUrl(website),
  };
}

function hasProfile(entry: {
  index: number;
  profile: CompanyProfile | null;
  row: CsvRow;
}): entry is CompanyRowEntry {
  return entry.profile !== null;
}

function curatedFoundingYear(profile: CompanyProfile) {
  if (profile.domain) {
    const byDomain = curatedFoundingYears.get(profile.domain);

    if (byDomain) {
      return byDomain;
    }
  }

  return curatedFoundingYears.get(normalizeName(profile.name)) ?? null;
}

function htmlDecode(value: string) {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(x?[0-9a-f]+);/gi, (_, code: string) => {
      const radix = code.startsWith("x") ? 16 : 10;
      const raw = code.startsWith("x") ? code.slice(1) : code;
      const parsed = Number.parseInt(raw, radix);

      return Number.isFinite(parsed) ? String.fromCodePoint(parsed) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function unwrapYahooUrl(href: string) {
  const decoded = href.replace(/&amp;/g, "&");
  const match = decoded.match(/\/RU=([\s\S]*?)\/RK=/i);

  return match?.[1] ? decodeURIComponent(match[1]) : decoded;
}

async function searchYahoo(query: string): Promise<SearchResult[]> {
  const url = `https://search.yahoo.com/search?p=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    headers: {
      "user-agent": userAgent,
    },
  });

  if (!response.ok) {
    return [];
  }

  const html = await response.text();
  const results: SearchResult[] = [];

  for (const match of html.matchAll(
    /<li[^>]*>\s*<div class="dd algo[\s\S]*?<\/li>/g,
  )) {
    const block = match[0];
    const anchor = block.match(
      /<a[^>]+href="([^"]+)"[\s\S]*?<h3[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>[\s\S]*?<\/h3>/,
    );
    const snippet = block.match(
      /<div class="compText[^"]*">[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/,
    );
    const facts = [
      ...block.matchAll(
        /<li[^>]*><label[^>]*>([\s\S]*?)<\/label>\s*([\s\S]*?)<\/li>/g,
      ),
    ].map(
      (fact) => `${htmlDecode(fact[1] ?? "")} ${htmlDecode(fact[2] ?? "")}`,
    );

    if (!anchor) {
      continue;
    }

    results.push({
      facts,
      snippet: snippet ? htmlDecode(snippet[1] ?? "") : "",
      title: htmlDecode(anchor[2] ?? ""),
      url: unwrapYahooUrl(anchor[1] ?? ""),
    });
  }

  return results;
}

function isRelevant(result: SearchResult, profile: CompanyProfile) {
  const haystack = normalizeName(
    [result.title, result.snippet, result.facts.join(" "), result.url].join(
      " ",
    ),
  );
  const normalizedName = normalizeName(profile.name);

  if (haystack.includes(normalizedName)) {
    return true;
  }

  if (profile.domain) {
    const domainStem = profile.domain.split(".")[0] ?? "";

    if (
      domainStem.length >= 4 &&
      haystack.includes(normalizeName(domainStem))
    ) {
      return true;
    }
  }

  const tokens = nameTokens(profile.name);

  return tokens.length > 0 && tokens.every((token) => haystack.includes(token));
}

function sourceScore(url: string, profile: CompanyProfile) {
  const host = safeHost(url);

  if (profile.domain && host.endsWith(profile.domain)) {
    return 35;
  }

  if (
    [
      "builtin.com",
      "cbinsights.com",
      "craft.co",
      "crunchbase.com",
      "datanyze.com",
      "forbes.com",
      "getlatka.com",
      "pitchbook.com",
      "tracxn.com",
      "wellfound.com",
      "zoominfo.com",
    ].some((trustedHost) => host.endsWith(trustedHost))
  ) {
    return 25;
  }

  if (
    [
      "deseret.com",
      "prnewswire.com",
      "techbuzznews.com",
      "utahbusiness.com",
      "utahmoneywatch.com",
    ].some((trustedHost) => host.endsWith(trustedHost))
  ) {
    return 18;
  }

  return 8;
}

function safeHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

function extractCandidates(
  result: SearchResult,
  profile: CompanyProfile,
): Candidate[] {
  if (!isRelevant(result, profile)) {
    return [];
  }

  const candidates: Candidate[] = [];
  const text = [result.title, result.snippet, ...result.facts]
    .join(" ")
    .replace(/\s+/g, " ");
  const patterns = [
    {
      confidence: "sourced-high",
      regex:
        /\b(?:year founded|founding date|founded date)\b[^.]{0,80}?\b((?:18|19|20)\d{2})\b/gi,
      score: 80,
    },
    {
      confidence: "sourced-high",
      regex:
        /\b(?:founded|established|incorporated)\b[^.]{0,110}?\b((?:18|19|20)\d{2})\b/gi,
      score: 70,
    },
    {
      confidence: "sourced-medium",
      regex:
        /\b(?:launched|started|created|got its start)\b[^.]{0,110}?\b((?:18|19|20)\d{2})\b/gi,
      score: 48,
    },
    {
      confidence: "sourced-medium",
      regex:
        /\b((?:18|19|20)\d{2})\b[^.]{0,60}?\b(?:founding|founded|established|incorporated|launch)\b/gi,
      score: 42,
    },
  ];

  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern.regex)) {
      const year = Number.parseInt(match[1] ?? "", 10);

      if (!validYear(year)) {
        continue;
      }

      const evidenceStart = Math.max(0, match.index ?? 0);
      const evidence = compactEvidence(
        text.slice(evidenceStart, evidenceStart + 240),
      );

      candidates.push({
        confidence: pattern.confidence,
        evidence,
        score: pattern.score + sourceScore(result.url, profile),
        source: result.url,
        year,
      });
    }
  }

  return candidates;
}

function validYear(year: number) {
  return Number.isInteger(year) && year >= 1800 && year <= CURRENT_YEAR;
}

function compactEvidence(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 280);
}

function rdapEvents(payload: unknown): RdapEvent[] {
  if (!isRecord(payload) || !Array.isArray(payload.events)) {
    return [];
  }

  return payload.events.filter(isRecord).map((event) => ({
    eventAction:
      typeof event.eventAction === "string" ? event.eventAction : undefined,
    eventDate:
      typeof event.eventDate === "string" ? event.eventDate : undefined,
  }));
}

async function sourceCandidates(profile: CompanyProfile, delayMs: number) {
  const queries = [
    `"${profile.name}" "${profile.domain ?? profile.name}" founded`,
    `"${profile.name}" Utah startup founded`,
    `${profile.name} PitchBook Tracxn founded`,
    `"${profile.name}" "year founded"`,
  ];
  const seenUrls = new Set<string>();
  const candidates: Candidate[] = [];

  for (const query of queries) {
    const results = await searchYahoo(query);

    for (const result of results.slice(0, 8)) {
      if (seenUrls.has(result.url)) {
        continue;
      }

      seenUrls.add(result.url);
      candidates.push(...extractCandidates(result, profile));
    }

    if (
      candidates.some((candidate) => candidate.confidence === "sourced-high")
    ) {
      break;
    }

    await delay(delayMs);
  }

  return candidates;
}

async function rdapCandidate(
  profile: CompanyProfile,
): Promise<Candidate | null> {
  if (!profile.domain) {
    return null;
  }

  try {
    const response = await fetch(`https://rdap.org/domain/${profile.domain}`, {
      headers: {
        accept: "application/rdap+json, application/json",
        "user-agent": userAgent,
      },
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    const registration = rdapEvents(payload).find((event) => {
      return event.eventAction?.toLowerCase() === "registration";
    });
    const year = registration?.eventDate
      ? new Date(registration.eventDate).getUTCFullYear()
      : null;

    if (!year || !validYear(year)) {
      return null;
    }

    return {
      confidence: "estimated-domain",
      evidence: `Domain registration year for ${profile.domain}; use as a proxy until company confirms the founding date.`,
      score: 35,
      source: `https://rdap.org/domain/${profile.domain}`,
      year,
    };
  } catch {
    return null;
  }
}

function fallbackCandidate(profile: CompanyProfile): Candidate {
  const normalizedStage = profile.stage?.toLowerCase().replace(/\s+/g, " ");
  const stageEstimate =
    normalizedStage === "pre-seed"
      ? 2024
      : normalizedStage === "seed"
        ? 2022
        : normalizedStage === "series a"
          ? 2020
          : normalizedStage === "series b"
            ? 2018
            : normalizedStage === "series c"
              ? 2016
              : normalizedStage === "series d+"
                ? 2013
                : 2021;

  return {
    confidence: "estimated-stage",
    evidence: `No direct founding-year source found in this pass; estimated from stage "${profile.stage ?? "unknown"}" and employee band "${profile.employeeBand ?? "unknown"}".`,
    score: 5,
    source: "educated estimate from seed stage/employee band",
    year: stageEstimate,
  };
}

async function enrichProfile(
  profile: CompanyProfile,
  delayMs: number,
): Promise<EnrichmentResult> {
  const curated = curatedFoundingYear(profile);

  if (curated) {
    return curated;
  }

  const sourcedCandidates = await sourceCandidates(profile, delayMs);
  const rdap =
    sourcedCandidates.length === 0 ? await rdapCandidate(profile) : null;
  const candidates = [
    ...sourcedCandidates,
    ...(rdap ? [rdap] : []),
    fallbackCandidate(profile),
  ].toSorted((a, b) => b.score - a.score);
  const winner = candidates[0];

  if (!winner) {
    throw new Error(`Unable to enrich ${profile.name}`);
  }

  return {
    confidence: winner.confidence,
    evidence: winner.evidence,
    source: winner.source,
    year: winner.year,
  };
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const absolutePath = path.resolve(options.csvPath);
  const csvText = await readFile(absolutePath, "utf8");
  const headers = withEnrichmentHeaders(csvHeaders(csvText));
  const rows = csvRows(csvText);
  const companyRows = rows
    .map((row, index) => ({ index, profile: profileFor(row), row }))
    .filter(hasProfile)
    .filter((entry) => {
      return !options.curatedOnly || curatedFoundingYear(entry.profile);
    })
    .filter((entry) => options.refresh || !valueFor(entry.row, YEAR_COLUMN))
    .slice(0, options.limit ?? undefined);
  const cache = new Map<string, EnrichmentResult>();

  for (const [position, entry] of companyRows.entries()) {
    const profile = entry.profile;

    if (!profile) {
      continue;
    }

    const cacheKey = profile.domain ?? normalizeName(profile.name);
    const result =
      cache.get(cacheKey) ?? (await enrichProfile(profile, options.delayMs));
    cache.set(cacheKey, result);

    rows[entry.index] = withValues(entry.row, [
      [YEAR_COLUMN, String(result.year)],
      [CONFIDENCE_COLUMN, result.confidence],
      [SOURCE_COLUMN, result.source],
      [EVIDENCE_COLUMN, result.evidence],
    ]);

    process.stderr.write(
      `[${position + 1}/${companyRows.length}] ${profile.name}: ${result.year} (${result.confidence})\n`,
    );

    await delay(options.delayMs);
  }

  if (options.dryRun) {
    process.stdout.write(stringifyCsv(headers, rows));
    return;
  }

  await writeFile(absolutePath, stringifyCsv(headers, rows), "utf8");
  process.stdout.write(
    JSON.stringify(
      {
        enrichedRows: companyRows.length,
        file: absolutePath,
        totalRows: rows.length,
      },
      null,
      2,
    ) + "\n",
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${String(error)}\n`);
  process.exitCode = 1;
});
