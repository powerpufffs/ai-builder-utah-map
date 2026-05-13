import { ExternalLink, Mail, MapPin, ShieldCheck } from "lucide-react";
import type { ResourceSearchResult } from "../resource-ranking";
import type { StartupMapCompany, StartupTimelineEvent } from "../types";

type ResultCardProps = {
  result: ResourceSearchResult;
  selectedCompanySlug: string | null;
  onOpenAddBusiness: () => void;
  onSelectCompany: (companySlug: string) => void;
  onViewCompanyOnMap: (companySlug: string) => void;
  timelineEvents: StartupTimelineEvent[];
};

function formatLocation(company: StartupMapCompany) {
  return [company.city, company.county].filter(Boolean).join(" / ") || "Utah";
}

function resultFitLabel(score: number) {
  return `${Math.min(99, Math.max(1, Math.round(score)))}% fit`;
}

function formatMoney(value: number | null) {
  if (value === null || value <= 0) {
    return "Unknown";
  }

  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(1)}B`;
  }

  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }

  return `$${value.toLocaleString()}`;
}

function formatEventDate(event: StartupTimelineEvent) {
  if (event.eventDate) {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      year: "numeric",
    }).format(new Date(event.eventDate));
  }

  return event.year?.toString() ?? "Undated";
}

function eventTypeLabel(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getCompanyTimeline(events: StartupTimelineEvent[], companyId: string) {
  return events
    .filter((event) => event.companyId === companyId)
    .toSorted((a, b) => (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 3);
}

function MatchReasons({ reasons }: { reasons: string[] }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {reasons.slice(0, 5).map((reason) => (
        <span
          className="startup-kicker border border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] px-2 py-1 text-[var(--app-gold-text)]"
          key={reason}
        >
          {reason}
        </span>
      ))}
    </div>
  );
}

function formatResourceList(values: string[], fallback: string) {
  if (values.length === 0) {
    return fallback;
  }

  if (values.length >= 20) {
    return "Statewide";
  }

  const visibleValues = values.slice(0, 3);
  const remainder = values.length - visibleValues.length;

  return remainder > 0
    ? `${visibleValues.join(", ")} +${remainder}`
    : visibleValues.join(", ");
}

function ResourceResultCard({ result }: { result: ResourceSearchResult }) {
  if (result.kind !== "resource") {
    return null;
  }

  const resource = result.resource;

  return (
    <article className="border border-[var(--app-border)] bg-[var(--app-panel-soft)] p-5 transition hover:border-[var(--app-cyan-border)] hover:bg-[var(--app-panel)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="startup-kicker text-[var(--app-subtle)]">
            {resource.category}
          </p>
          <h2 className="mt-2 font-heading text-xl font-semibold text-[var(--app-text)]">
            {result.title}
          </h2>
          <p className="startup-meta mt-2 text-[var(--app-subtle)]">
            {formatResourceList(resource.locations, "Utah")} /{" "}
            {formatResourceList(resource.audience, "Broad audience")}
          </p>
        </div>
        <span className="startup-kicker border border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] px-2 py-1 text-[var(--app-gold-text)]">
          {resultFitLabel(result.score)}
        </span>
      </div>

      <p className="mt-4 line-clamp-4 text-sm leading-6 text-[var(--app-text-soft)]">
        {result.summary}
      </p>
      <MatchReasons reasons={result.matchReasons} />

      <div className="mt-5 grid grid-cols-3 border-y border-[var(--app-border)] bg-[var(--app-bg-45)] max-sm:grid-cols-1">
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-sm:border-b max-sm:border-r-0">
          <p className="startup-kicker text-[var(--app-subtle)]">Audience</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {formatResourceList(resource.audience, "Any")}
          </p>
        </div>
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-sm:border-b max-sm:border-r-0">
          <p className="startup-kicker text-[var(--app-subtle)]">Coverage</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {formatResourceList(resource.locations, "Utah")}
          </p>
        </div>
        <div className="px-3 py-3">
          <p className="startup-kicker text-[var(--app-subtle)]">Topics</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {formatResourceList(resource.topics, "Resource")}
          </p>
        </div>
      </div>

      <div className="mt-4 border border-[var(--app-border)] bg-[var(--app-panel-soft)] px-4 py-4">
        <p className="startup-kicker text-[var(--app-subtle)]">
          Source / next step
        </p>
        <p className="mt-3 text-sm leading-6 text-[var(--app-text-soft)]">
          {result.nextStep}
        </p>
        <p className="startup-meta mt-2 text-[var(--app-subtle)]">
          {resource.sourceLabel} / {result.trustLabel}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {resource.url ? (
          <a
            className="startup-action-label inline-flex h-10 items-center justify-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
            href={resource.url}
            rel="noreferrer"
            target="_blank"
          >
            Open resource
            <ExternalLink className="size-4" />
          </a>
        ) : null}
        {resource.email ? (
          <a
            className="startup-action-label inline-flex h-10 items-center justify-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
            href={`mailto:${resource.email}`}
          >
            Email contact
            <Mail className="size-4" />
          </a>
        ) : null}
      </div>
    </article>
  );
}

function CompanyResultCard({
  onOpenAddBusiness,
  onSelectCompany,
  onViewCompanyOnMap,
  result,
  selected,
  timelineEvents,
}: {
  result: ResourceSearchResult;
  selected: boolean;
  timelineEvents: StartupTimelineEvent[];
  onOpenAddBusiness: () => void;
  onSelectCompany: (companySlug: string) => void;
  onViewCompanyOnMap: (companySlug: string) => void;
}) {
  if (result.kind !== "company") {
    return null;
  }

  const company = result.company;
  const timeline = getCompanyTimeline(timelineEvents, company.id);
  const latestEvent = timeline[0] ?? null;

  return (
    <article
      aria-label={`Expand ${company.name}`}
      className={[
        "cursor-pointer border p-5 transition",
        selected
          ? "border-[var(--app-gold-border)] bg-[var(--app-gold-soft)]"
          : "border-[var(--app-border)] bg-[var(--app-panel-soft)] hover:border-[var(--app-cyan-border)] hover:bg-[var(--app-panel)]",
      ].join(" ")}
      onClick={() => onSelectCompany(company.slug)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelectCompany(company.slug);
        }
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="startup-kicker text-[var(--app-subtle)]">
            Company profile
          </p>
          <h2 className="mt-2 font-heading text-xl font-semibold text-[var(--app-text)]">
            {result.title}
          </h2>
          <p className="startup-meta mt-2 text-[var(--app-subtle)]">
            {formatLocation(company)} /{" "}
            {company.sectors[0]?.name ?? "Unknown sector"}
          </p>
        </div>
        <span className="startup-kicker border border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] px-2 py-1 text-[var(--app-gold-text)]">
          {resultFitLabel(result.score)}
        </span>
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-[var(--app-text-soft)]">
        {result.summary}
      </p>
      <MatchReasons reasons={result.matchReasons} />

      <div className="mt-5 grid grid-cols-3 border-y border-[var(--app-border)] bg-[var(--app-bg-45)] max-sm:grid-cols-1">
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-sm:border-b max-sm:border-r-0">
          <p className="startup-kicker text-[var(--app-subtle)]">Stage</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {company.stage?.name ?? "Unknown"}
          </p>
        </div>
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-sm:border-b max-sm:border-r-0">
          <p className="startup-kicker text-[var(--app-subtle)]">Team</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {company.employeeBand ?? "Unknown"}
          </p>
        </div>
        <div className="px-3 py-3">
          <p className="startup-kicker text-[var(--app-subtle)]">Hiring</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {company.hiringStatus === "hiring" ? "Hiring" : "Unknown"}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 border border-[var(--app-border)] bg-[var(--app-bg-45)] max-lg:grid-cols-2 max-sm:grid-cols-1">
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-lg:border-b">
          <p className="startup-kicker text-[var(--app-subtle)]">Founded</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {company.yearFounded ?? "Unknown"}
          </p>
        </div>
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-lg:border-b max-lg:border-r-0">
          <p className="startup-kicker text-[var(--app-subtle)]">Revenue</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {formatMoney(company.revenueUsd)}
          </p>
        </div>
        <div className="border-r border-[var(--app-border)] px-3 py-3 max-sm:border-b max-sm:border-r-0">
          <p className="startup-kicker text-[var(--app-subtle)]">Funding</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {formatMoney(company.fundingTotalUsd)}
          </p>
        </div>
        <div className="px-3 py-3">
          <p className="startup-kicker text-[var(--app-subtle)]">History</p>
          <p className="mt-1 truncate font-mono text-sm text-[var(--app-text)]">
            {timeline.length > 0 ? `${timeline.length} signals` : "Seed only"}
          </p>
        </div>
      </div>

      <div className="mt-4 border border-[var(--app-border)] bg-[var(--app-panel-soft)] px-4 py-4">
        <p className="startup-kicker text-[var(--app-subtle)]">
          Timeline / history
        </p>
        {latestEvent ? (
          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="startup-kicker border border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] px-2 py-1 text-[var(--app-gold-text)]">
                {eventTypeLabel(latestEvent.eventType)}
              </span>
              <span className="startup-meta text-[var(--app-subtle)]">
                {formatEventDate(latestEvent)}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-[var(--app-text-soft)]">
              {latestEvent.title}
              {latestEvent.summary ? `: ${latestEvent.summary}` : ""}
            </p>
            <p className="startup-meta mt-2 text-[var(--app-subtle)]">
              {latestEvent.sourceKind === "profile_field"
                ? "Profile field"
                : latestEvent.sourceLabel}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm leading-6 text-[var(--app-muted)]">
            This company has a seeded profile, but no reviewed timeline events
            yet. Treat the match as a discovery lead until the profile is
            claimed or sourced.
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          className="startup-action-label inline-flex h-10 items-center justify-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onViewCompanyOnMap(company.slug);
          }}
        >
          View on map
          <MapPin className="size-4" />
        </button>
        <button
          className="startup-action-label inline-flex h-10 items-center justify-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenAddBusiness();
          }}
        >
          Claim/update
          <ShieldCheck className="size-4" />
        </button>
      </div>
    </article>
  );
}

export function ResultCard({
  onOpenAddBusiness,
  onSelectCompany,
  onViewCompanyOnMap,
  result,
  selectedCompanySlug,
  timelineEvents,
}: ResultCardProps) {
  if (result.kind === "resource") {
    return <ResourceResultCard result={result} />;
  }

  return (
    <CompanyResultCard
      result={result}
      selected={selectedCompanySlug === result.company.slug}
      timelineEvents={timelineEvents}
      onOpenAddBusiness={onOpenAddBusiness}
      onSelectCompany={onSelectCompany}
      onViewCompanyOnMap={onViewCompanyOnMap}
    />
  );
}
