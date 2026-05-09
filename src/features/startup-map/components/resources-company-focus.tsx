"use client";

import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type { StartupMapCompany, StartupTimelineEvent } from "../types";

type ResourcesCompanyFocusProps = {
  company: StartupMapCompany;
  timelineEvents: StartupTimelineEvent[];
  onBack: () => void;
  onOpenAddBusiness: () => void;
  onViewCompanyOnMap: (companySlug: string) => void;
};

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

function formatDate(value: string | null) {
  if (!value) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatEventDate(event: StartupTimelineEvent) {
  if (event.eventDate) {
    return formatDate(event.eventDate);
  }

  return event.year?.toString() ?? "Undated";
}

function titleCase(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function locationLabel(company: StartupMapCompany) {
  return [company.city, company.county, company.state]
    .filter(Boolean)
    .join(" / ");
}

function DetailMetric({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="border border-[var(--app-border)] bg-[var(--app-panel-soft)] px-4 py-4">
      <p className="startup-kicker text-[var(--app-subtle)]">{label}</p>
      <p className="mt-2 truncate font-mono text-xl text-[var(--app-text)]">
        {value}
      </p>
    </div>
  );
}

export function ResourcesCompanyFocus({
  company,
  onBack,
  onOpenAddBusiness,
  onViewCompanyOnMap,
  timelineEvents,
}: ResourcesCompanyFocusProps) {
  const companyTimeline = timelineEvents
    .filter((event) => event.companyId === company.id)
    .toSorted((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const sectors = company.sectors.map((sector) => sector.name);

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[var(--app-bg)] max-lg:overflow-visible">
      <div className="relative overflow-hidden border-b border-[var(--app-border)] px-7 py-7 max-sm:px-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(142,203,255,0.18),transparent_34%),radial-gradient(circle_at_82%_16%,rgba(95,149,200,0.14),transparent_28%),linear-gradient(var(--map-grid-line)_1px,transparent_1px),linear-gradient(90deg,var(--map-grid-line-strong)_1px,transparent_1px)] bg-[size:auto,auto,24px_24px,24px_24px]" />
        {company.logoUrl ? (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-[58%] opacity-25 blur-2xl saturate-150"
            style={{
              backgroundImage: `linear-gradient(90deg, transparent, var(--app-bg-80)), url(${company.logoUrl})`,
              backgroundPosition: "center right",
              backgroundRepeat: "no-repeat",
              backgroundSize: "contain",
            }}
          />
        ) : null}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--app-bg)] via-[var(--app-bg-80)] to-[var(--app-bg-45)]" />
        <div className="relative">
          <button
            className="startup-action-label inline-flex h-10 items-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-gold-border)] hover:text-[var(--app-text)]"
            type="button"
            onClick={onBack}
          >
            <ArrowLeft className="size-4" />
            Back to recommendations
          </button>

          <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div>
              <p className="startup-kicker text-[var(--app-gold-text)]">
                Focused company brief
              </p>
              <h1 className="mt-3 font-heading text-5xl font-semibold uppercase tracking-tight text-[var(--app-text)] max-md:text-4xl">
                {company.name}
              </h1>
              <p className="mt-4 max-w-4xl text-base leading-8 text-[var(--app-text-soft)]">
                {company.description ??
                  "This seeded profile is waiting for a founder-confirmed description."}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {sectors.map((sector) => (
                  <span
                    className="startup-kicker border border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] px-2 py-1 text-[var(--app-gold-text)]"
                    key={sector}
                  >
                    {sector}
                  </span>
                ))}
                <span className="startup-kicker border border-[var(--app-border)] bg-[var(--app-panel)] px-2 py-1 text-[var(--app-text-soft)]">
                  {company.stage?.name ?? "Unknown stage"}
                </span>
                <span className="startup-kicker border border-[var(--app-border)] bg-[var(--app-panel)] px-2 py-1 text-[var(--app-text-soft)]">
                  {locationLabel(company) || "Utah"}
                </span>
              </div>
            </div>

            <div className="border border-[var(--app-cyan-border)] bg-[var(--app-bg-80)] p-5">
              <div className="mb-5 flex items-center gap-4 border-b border-[var(--app-border)] pb-5">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden border border-[var(--app-border-strong)] bg-[var(--app-text)] text-[var(--app-bg)]">
                  {company.logoUrl ? (
                    <div
                      className="size-full bg-contain bg-center bg-no-repeat"
                      style={{ backgroundImage: `url(${company.logoUrl})` }}
                    />
                  ) : (
                    <span className="font-heading text-2xl font-semibold uppercase">
                      {company.name.slice(0, 2)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="startup-kicker text-[var(--app-subtle)]">
                    Company banner
                  </p>
                  <p className="mt-1 truncate font-heading text-lg font-semibold uppercase text-[var(--app-text)]">
                    {company.name}
                  </p>
                </div>
              </div>
              <p className="startup-kicker text-[var(--app-gold-text)]">
                Trust snapshot
              </p>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[var(--app-muted)]">
                    Profile completeness
                  </span>
                  <span className="font-mono text-xl text-[var(--app-text)]">
                    {company.profileCompleteness.score}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden bg-[var(--app-panel-strong)]">
                  <div
                    className="h-full bg-gradient-to-r from-[var(--app-orange-text)] via-[var(--app-gold-fill)] to-[var(--app-cyan-fill)]"
                    style={{ width: `${company.profileCompleteness.score}%` }}
                  />
                </div>
                <p className="text-sm leading-6 text-[var(--app-muted)]">
                  {company.profileCompleteness.nextAction}
                </p>
                <p className="startup-meta text-[var(--app-subtle)]">
                  Last confirmed: {formatDate(company.lastConfirmedAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              className="startup-action-label inline-flex h-11 items-center justify-center gap-2 border border-[var(--app-gold-border)] px-4 text-[var(--app-gold-text)] transition hover:bg-[var(--app-gold-soft)]"
              type="button"
              onClick={() => onViewCompanyOnMap(company.slug)}
            >
              <MapPin className="size-4" />
              View on map
            </button>
            <button
              className="startup-action-label inline-flex h-11 items-center justify-center gap-2 border border-[var(--app-border)] px-4 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
              type="button"
              onClick={() => onOpenAddBusiness()}
            >
              <ShieldCheck className="size-4" />
              Claim/update profile
            </button>
            {company.websiteUrl ? (
              <a
                className="startup-action-label inline-flex h-11 items-center justify-center gap-2 border border-[var(--app-border)] px-4 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
                href={company.websiteUrl}
                rel="noreferrer"
                target="_blank"
              >
                Website
                <ExternalLink className="size-4" />
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="p-7 max-sm:p-4">
        <div className="grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
          <DetailMetric label="Founded" value={company.yearFounded ?? "TBD"} />
          <DetailMetric
            label="Employees"
            value={company.employeeBand ?? "Unknown"}
          />
          <DetailMetric
            label="Revenue"
            value={formatMoney(company.revenueUsd)}
          />
          <DetailMetric
            label="Funding"
            value={formatMoney(company.fundingTotalUsd)}
          />
        </div>

        <section className="mt-6 border border-[var(--app-border)] bg-[var(--app-panel-soft)] p-5">
          <div className="flex items-center gap-3">
            <TrendingUp className="size-5 text-[var(--app-cyan-text)]" />
            <div>
              <p className="font-heading text-xl font-semibold uppercase text-[var(--app-text)]">
                Timeline and history
              </p>
              <p className="startup-meta mt-1 text-[var(--app-subtle)]">
                Sourced events and structured profile fields only.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {companyTimeline.length > 0 ? (
              companyTimeline.slice(0, 8).map((event) => (
                <div
                  className="border border-[var(--app-border)] bg-[var(--app-bg-70)] px-4 py-4"
                  key={event.id}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="startup-kicker border border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] px-2 py-1 text-[var(--app-gold-text)]">
                      {titleCase(event.eventType)}
                    </span>
                    <span className="startup-meta text-[var(--app-subtle)]">
                      {formatEventDate(event)}
                    </span>
                    <span className="startup-meta text-[var(--app-subtle)]">
                      {event.sourceLabel}
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-sm text-[var(--app-text)]">
                    {event.title}
                  </p>
                  {event.summary ? (
                    <p className="mt-2 text-sm leading-6 text-[var(--app-muted)]">
                      {event.summary}
                    </p>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="border border-[var(--app-border)] bg-[var(--app-bg-70)] p-5 text-sm leading-6 text-[var(--app-muted)]">
                No reviewed timeline events are attached yet. This is still a
                useful discovery lead, but it should be treated as a seeded
                profile until the company is claimed or sourced.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
