import type {
  StartupMapCompany,
  StartupTimelineEvent,
  StartupTimelineEventType,
} from "./types";

export const TIMELINE_START_YEAR = 1990;
export const TIMELINE_END_YEAR = 2026;

const formationEventTypes = new Set<StartupTimelineEventType>([
  "founded",
  "incorporated",
]);
const terminalEventTypes = new Set<StartupTimelineEventType>(["shutdown"]);
const fundingEventTypes = new Set<StartupTimelineEventType>([
  "funding",
  "valuation",
]);

type CompanyTimelineWindow = {
  firstKnownYear: number | null;
  terminalYear: number | null;
};

export function clampTimelineYear(year: number) {
  return Math.min(TIMELINE_END_YEAR, Math.max(TIMELINE_START_YEAR, year));
}

function earlierYear(current: number | null, next: number) {
  return current === null ? next : Math.min(current, next);
}

function buildTimelineWindows(
  companies: StartupMapCompany[],
  events: StartupTimelineEvent[],
) {
  const windows = new Map<string, CompanyTimelineWindow>();

  for (const company of companies) {
    windows.set(company.id, {
      firstKnownYear: company.yearFounded,
      terminalYear: null,
    });
  }

  for (const event of events) {
    if (!event.year) {
      continue;
    }

    const window = windows.get(event.companyId) ?? {
      firstKnownYear: null,
      terminalYear: null,
    };

    if (formationEventTypes.has(event.eventType)) {
      window.firstKnownYear = earlierYear(window.firstKnownYear, event.year);
    } else if (window.firstKnownYear === null) {
      window.firstKnownYear = event.year;
    }

    if (terminalEventTypes.has(event.eventType)) {
      window.terminalYear = earlierYear(window.terminalYear, event.year);
    }

    windows.set(event.companyId, window);
  }

  return windows;
}

export function getTimelineVisibleCompanies(
  companies: StartupMapCompany[],
  events: StartupTimelineEvent[],
  year: number,
) {
  const selectedYear = clampTimelineYear(year);
  const windows = buildTimelineWindows(companies, events);

  return companies.filter((company) => {
    const window = windows.get(company.id);
    const firstKnownYear = window?.firstKnownYear ?? null;

    if (firstKnownYear === null) {
      return selectedYear >= TIMELINE_END_YEAR;
    }

    if (firstKnownYear > selectedYear) {
      return false;
    }

    return !window?.terminalYear || selectedYear <= window.terminalYear;
  });
}

export function getTimelineFundingUsd(
  events: StartupTimelineEvent[],
  year: number,
  mode: "cumulative" | "selected-year",
) {
  const selectedYear = clampTimelineYear(year);
  let fundingUsd = 0;

  for (const event of events) {
    if (!event.year || !fundingEventTypes.has(event.eventType)) {
      continue;
    }

    if (mode === "selected-year" && event.year !== selectedYear) {
      continue;
    }

    if (mode === "cumulative" && event.year > selectedYear) {
      continue;
    }

    fundingUsd += event.amountUsd ?? 0;
  }

  return fundingUsd;
}
