"use client";

import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Gauge,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  buildProfileBadges,
  hasTrustedFreshness,
  profileCompletenessLevelLabels,
} from "../profile-incentives";
import type { StartupMapCompany, StartupMapResponse } from "../types";

type ProfilesViewProps = {
  data: StartupMapResponse;
  selectedCompanySlug: string | null;
  onSelectCompany: (companySlug: string) => void;
};

type ProfileListProps = {
  companies: StartupMapCompany[];
  emptyLabel: string;
  kicker: string;
  selectedCompanySlug: string | null;
  title: string;
  onSelectCompany: (companySlug: string) => void;
};

function formatLocation(company: StartupMapCompany) {
  return [company.city, company.county, company.state]
    .filter(Boolean)
    .join(" / ");
}

function sortByCompleteness(companies: StartupMapCompany[]) {
  return [...companies].toSorted(
    (a, b) =>
      b.profileCompleteness.score - a.profileCompleteness.score ||
      a.name.localeCompare(b.name),
  );
}

function sortByLowestCompleteness(companies: StartupMapCompany[]) {
  return [...companies].toSorted(
    (a, b) =>
      a.profileCompleteness.score - b.profileCompleteness.score ||
      a.name.localeCompare(b.name),
  );
}

function CompletenessBar({ company }: { company: StartupMapCompany }) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3">
        <p className="startup-kicker text-slate-500">
          {profileCompletenessLevelLabels[company.profileCompleteness.level]}
        </p>
        <p className="startup-kicker text-[#8ecbff]">
          {company.profileCompleteness.score}%
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden bg-white/[0.06]">
        <div
          className="h-full bg-gradient-to-r from-[#a9bed3] via-[#8ecbff] to-[#5f95c8]"
          style={{
            width: `${company.profileCompleteness.score}%`,
          }}
        />
      </div>
    </div>
  );
}

function ProfileListItem({
  company,
  selected,
  onSelectCompany,
}: {
  company: StartupMapCompany;
  selected: boolean;
  onSelectCompany: (companySlug: string) => void;
}) {
  const badges = buildProfileBadges(company).slice(0, 3);

  return (
    <button
      aria-pressed={selected}
      className={[
        "block w-full border px-4 py-4 text-left transition",
        selected
          ? "border-[#8ecbff]/80 bg-[#8ecbff]/10"
          : "border-white/10 bg-white/[0.025] hover:border-[#5f95c8]/70 hover:bg-white/[0.04]",
      ].join(" ")}
      type="button"
      onClick={() => onSelectCompany(company.slug)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-heading text-sm font-semibold uppercase text-white">
            {company.name}
          </p>
          <p className="startup-meta mt-1 truncate text-slate-500">
            {formatLocation(company) || "Utah"} /{" "}
            {company.sectors[0]?.name ?? "Unknown sector"}
          </p>
        </div>
        {company.profileCompleteness.level === "investor_ready" ? (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#5f95c8]" />
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {badges.map((badge) => (
          <span
            className="startup-kicker border border-white/10 bg-[#050b12]/70 px-2 py-1 text-slate-300"
            key={badge.label}
          >
            {badge.label}
          </span>
        ))}
      </div>

      <CompletenessBar company={company} />
      <p className="startup-body-compact mt-3 line-clamp-1 text-slate-400">
        {company.profileCompleteness.nextAction}
      </p>
    </button>
  );
}

function ProfileList({
  companies,
  emptyLabel,
  kicker,
  onSelectCompany,
  selectedCompanySlug,
  title,
}: ProfileListProps) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="startup-section-title text-white">{title}</p>
          <p className="startup-meta mt-1 text-slate-500">{kicker}</p>
        </div>
        <p className="startup-kicker text-[#8ecbff]">{companies.length}</p>
      </div>

      {companies.length > 0 ? (
        <div className="space-y-3">
          {companies.slice(0, 6).map((company) => (
            <ProfileListItem
              company={company}
              key={company.id}
              selected={selectedCompanySlug === company.slug}
              onSelectCompany={onSelectCompany}
            />
          ))}
        </div>
      ) : (
        <div className="border border-white/10 bg-white/[0.025] p-4 text-sm leading-6 text-slate-400">
          {emptyLabel}
        </div>
      )}
    </section>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
}) {
  return (
    <div className="border border-white/10 bg-white/[0.025] px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="startup-kicker text-slate-500">{label}</p>
        <Icon className="size-4 text-[#5f95c8]" />
      </div>
      <p className="mt-2 font-mono text-2xl text-white">{value}</p>
    </div>
  );
}

export function ProfilesView({
  data,
  onSelectCompany,
  selectedCompanySlug,
}: ProfilesViewProps) {
  const companies = data.companies;
  const investorReady = sortByCompleteness(
    companies.filter(
      (company) => company.profileCompleteness.level === "investor_ready",
    ),
  );
  const mostComplete = sortByCompleteness(companies);
  const hiring = sortByCompleteness(
    companies.filter((company) => company.hiringStatus === "hiring"),
  );
  const recentlyConfirmed = sortByCompleteness(
    companies.filter((company) => hasTrustedFreshness(company)),
  );
  const needsClaim = sortByLowestCompleteness(
    companies.filter((company) => !company.claimedAt),
  );
  const needsUpdate = sortByLowestCompleteness(
    companies.filter(
      (company) =>
        company.profileCompleteness.level === "seed" ||
        company.profileCompleteness.level === "needs_update" ||
        company.profileCompleteness.stale.length > 0,
    ),
  );
  const averageScore =
    companies.length === 0
      ? 0
      : Math.round(
          companies.reduce(
            (total, company) => total + company.profileCompleteness.score,
            0,
          ) / companies.length,
        );

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#050b12] p-6 max-lg:overflow-visible max-sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="startup-kicker text-[#5f95c8]">PROFILES</p>
          <h1 className="mt-3 font-heading text-3xl font-semibold uppercase text-white">
            Ecosystem lists
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
            Profile health turns the map into a maintenance loop: complete
            profiles get surfaced, stale profiles get obvious next actions, and
            claimed companies become easier for candidates and investors to
            trust.
          </p>
        </div>
        <div className="border border-white/10 px-4 py-3 text-right">
          <p className="startup-kicker text-slate-500">VISIBLE PROFILES</p>
          <p className="mt-1 font-mono text-2xl text-[#8ecbff]">
            {data.summary.visibleCompanies.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <Metric
          icon={Gauge}
          label="Avg completeness"
          value={`${averageScore}%`}
        />
        <Metric
          icon={Sparkles}
          label="Investor ready"
          value={investorReady.length.toLocaleString()}
        />
        <Metric
          icon={BriefcaseBusiness}
          label="Hiring now"
          value={hiring.length.toLocaleString()}
        />
        <Metric
          icon={ShieldAlert}
          label="Unclaimed"
          value={needsClaim.length.toLocaleString()}
        />
      </div>

      <div className="mt-7 grid gap-7 xl:grid-cols-2">
        <ProfileList
          companies={investorReady}
          emptyLabel="No visible profile has reached investor-ready status yet. Claiming, verification, hiring status, and a fresh confirmation are the fastest path."
          kicker="Claimed, verified, complete, and fresh"
          selectedCompanySlug={selectedCompanySlug}
          title="Investor-ready profiles"
          onSelectCompany={onSelectCompany}
        />
        <ProfileList
          companies={mostComplete}
          emptyLabel="No profiles match the current filters."
          kicker="Best public presence in the current view"
          selectedCompanySlug={selectedCompanySlug}
          title="Most complete"
          onSelectCompany={onSelectCompany}
        />
        <ProfileList
          companies={hiring}
          emptyLabel="No visible company has confirmed active hiring yet."
          kicker="Candidate-facing visibility"
          selectedCompanySlug={selectedCompanySlug}
          title="Hiring now"
          onSelectCompany={onSelectCompany}
        />
        <ProfileList
          companies={recentlyConfirmed}
          emptyLabel="No visible profile has a recent confirmation yet."
          kicker="Freshness earns trust"
          selectedCompanySlug={selectedCompanySlug}
          title="Recently confirmed"
          onSelectCompany={onSelectCompany}
        />
        <ProfileList
          companies={needsClaim}
          emptyLabel="Every visible company has claimed its profile."
          kicker="Social pressure queue"
          selectedCompanySlug={selectedCompanySlug}
          title="Needs claim"
          onSelectCompany={onSelectCompany}
        />
        <ProfileList
          companies={needsUpdate}
          emptyLabel="The visible set is current enough for now."
          kicker="Lowest effort, highest trust gain"
          selectedCompanySlug={selectedCompanySlug}
          title="Needs update"
          onSelectCompany={onSelectCompany}
        />
      </div>

      <div className="mt-8 border border-[#5f95c8]/30 bg-[#5f95c8]/10 p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-10 shrink-0 place-items-center border border-[#5f95c8]/50 text-[#5f95c8]">
            <Building2 className="size-5" />
          </div>
          <div>
            <p className="startup-section-title text-white">
              Incentive loop now visible
            </p>
            <p className="startup-body mt-2 max-w-3xl text-slate-300">
              The next product step is to connect these next actions to owner
              and VC submission flows, so claiming, confirming hiring, and
              posting announcements directly improve public placement.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
