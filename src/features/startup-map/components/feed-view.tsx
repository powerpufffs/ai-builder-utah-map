"use client";

import { CalendarClock, SlidersHorizontal, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import type { AddBusinessDialogMode } from "./add-business-dialog";
import {
  EmptyFeedState,
  FeedCard,
  FeedComposer,
  FeedMetric,
} from "./feed-view-parts";
import { FilterPanel } from "./filter-panel";
import { ProfilePanel } from "./profile-panel";
import { StatusBadge } from "./profile-panel-parts";
import { cn } from "@/lib/utils";
import {
  buildFeedItems,
  buildPromotedFeedItems,
  feedFilters,
  matchesFilter,
  type FeedFilter,
} from "./feed-view-model";
import type { StartupMapFilterKey } from "../filter-options";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupTimelineEvent,
} from "../types";
import type { StartupMapUrlState } from "../url-state";

type FeedViewProps = {
  data: StartupMapResponse;
  filterState: Pick<StartupMapUrlState, StartupMapFilterKey>;
  profileAttentionKey: number;
  selectedCompany: StartupMapCompany | null;
  submissionFormReady?: boolean | undefined;
  timelineEvents: StartupTimelineEvent[];
  onClearFilters: () => void;
  onCloseProfile: () => void;
  onOpenAddBusiness: (
    company?: StartupMapCompany,
    mode?: AddBusinessDialogMode,
  ) => void;
  onOpenFocusedProfile: (companySlug: string) => void;
  onSelectCompany: (companySlug: string) => void;
  onToggleArray: (
    key: StartupMapFilterKey,
    value: string,
    activeValues: string[],
  ) => void;
  onViewTimeline: () => void;
};

export function FeedView({
  data,
  filterState,
  onOpenAddBusiness,
  onClearFilters,
  onCloseProfile,
  onOpenFocusedProfile,
  onSelectCompany,
  onToggleArray,
  onViewTimeline,
  profileAttentionKey,
  selectedCompany,
  submissionFormReady = true,
  timelineEvents,
}: FeedViewProps) {
  const [activeFilter, setActiveFilter] = useState<FeedFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const feedItems = useMemo(() => buildFeedItems(data), [data]);
  const promotedItems = useMemo(() => buildPromotedFeedItems(data), [data]);
  const visiblePromotedItems = useMemo(
    () => promotedItems.filter((item) => matchesFilter(item, activeFilter)),
    [activeFilter, promotedItems],
  );
  const visibleItems = useMemo(
    () => feedItems.filter((item) => matchesFilter(item, activeFilter)),
    [activeFilter, feedItems],
  );
  const leadItem = visibleItems[0] ?? null;
  const restItems = visibleItems.slice(1);
  const profileCompany = selectedCompany ?? data.companies[0] ?? null;
  const sourcedEventCount = data.timeline.events.filter(
    (event) => event.sourceKind === "company_event",
  ).length;
  const hiringSignalCount = feedItems.filter(
    (item) => item.category === "hiring",
  ).length;
  const promotedSignalCount = promotedItems.length;
  const needsRefreshCount = data.companies.filter(
    (company) =>
      company.profileCompleteness.level === "needs_update" ||
      company.profileCompleteness.stale.length > 0,
  ).length;
  const activeFilterCount = Object.values(filterState).reduce(
    (count, values) => count + values.length,
    0,
  );
  const chromeOpen = filtersOpen || profileOpen;
  const isFilteredFeed =
    data.summary.visibleCompanies < data.summary.totalCompanies;

  function handleInspectCompany(companySlug: string) {
    onSelectCompany(companySlug);
    setProfileOpen(true);
  }

  function handleCloseProfilePanel() {
    setProfileOpen(false);
    onCloseProfile();
  }

  return (
    <div className="relative h-full min-h-0 overflow-hidden bg-[var(--app-bg)]">
      <div className="h-full min-h-0 overflow-y-auto">
        <div className="mx-auto min-h-full max-w-4xl px-6 py-6 max-sm:px-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <p className="startup-kicker text-[var(--app-cyan-text)]">
                  Ecosystem feed
                </p>
                <StatusBadge compact tone="blue">
                  {data.summary.visibleCompanies.toLocaleString()} profiles
                </StatusBadge>
              </div>
              <h1 className="mt-3 font-heading text-3xl font-semibold text-[var(--app-text)]">
                Updates from Utah companies
              </h1>
              <p className="startup-body mt-2 max-w-3xl text-[var(--app-muted)]">
                Funding, hiring, product, and profile updates backed by public
                sources or verified profile fields.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                aria-expanded={filtersOpen}
                className={cn(
                  "startup-action-label inline-flex h-11 items-center justify-center gap-2 border px-4 transition",
                  filtersOpen
                    ? "border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] text-[var(--app-gold-text)]"
                    : "border-[var(--app-border)] text-[var(--app-muted)] hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]",
                )}
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <SlidersHorizontal className="size-4" />
                Filters
                {activeFilterCount > 0 ? (
                  <span className="text-[var(--app-gold-text)]">
                    {activeFilterCount}
                  </span>
                ) : null}
              </button>
              <button
                aria-expanded={profileOpen}
                className={cn(
                  "startup-action-label inline-flex h-11 items-center justify-center gap-2 border px-4 transition",
                  profileOpen
                    ? "border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] text-[var(--app-gold-text)]"
                    : "border-[var(--app-border)] text-[var(--app-muted)] hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]",
                )}
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <UserRound className="size-4" />
                Profile
              </button>
              <button
                className="startup-action-label inline-flex h-11 items-center justify-center gap-2 border border-[var(--app-border)] px-4 text-[var(--app-muted)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
                type="button"
                onClick={onViewTimeline}
              >
                <CalendarClock className="size-4" />
                Timeline
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-4 gap-6 max-xl:grid-cols-2 max-sm:grid-cols-1">
            <FeedMetric
              label="Sourced posts"
              value={sourcedEventCount.toLocaleString()}
            />
            <FeedMetric
              label="Hiring signals"
              value={hiringSignalCount.toLocaleString()}
            />
            <FeedMetric
              label="Promoted"
              value={promotedSignalCount.toLocaleString()}
            />
            <FeedMetric
              label="Needs refresh"
              value={needsRefreshCount.toLocaleString()}
            />
          </div>

          {isFilteredFeed ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] px-4 py-3">
              <p className="startup-body-compact text-[var(--app-muted)]">
                Feed is narrowed to{" "}
                <span className="font-semibold text-[var(--app-text)]">
                  {data.summary.visibleCompanies.toLocaleString()}
                </span>{" "}
                of {data.summary.totalCompanies.toLocaleString()} profiles by
                the current filters/search.
              </p>
              <button
                className="startup-action-label inline-flex h-9 items-center justify-center border border-[var(--app-gold-border)] px-3 text-[var(--app-gold-text)] transition hover:bg-[var(--app-gold-soft)]"
                type="button"
                onClick={onClearFilters}
              >
                Clear filters
              </button>
            </div>
          ) : null}

          <div className="mt-6">
            <FeedComposer
              selectedCompany={selectedCompany}
              submissionFormReady={submissionFormReady}
              onOpenAddBusiness={onOpenAddBusiness}
            />
          </div>

          {visiblePromotedItems.length > 0 ? (
            <section className="mt-6 py-3">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-3 px-3">
                <div>
                  <p className="startup-kicker text-[var(--app-orange-text)]">
                    Priority signals
                  </p>
                  <h2 className="startup-section-title mt-1 text-[var(--app-text)]">
                    Hiring and raising signals
                  </h2>
                </div>
                <StatusBadge compact tone="gold">
                  {visiblePromotedItems.length.toLocaleString()}
                </StatusBadge>
              </div>
              <div>
                {visiblePromotedItems.slice(0, 3).map((item) => (
                  <FeedCard
                    item={item}
                    key={item.id}
                    submissionFormReady={submissionFormReady}
                    variant="promoted"
                    onOpenAddBusiness={onOpenAddBusiness}
                    onSelectCompany={handleInspectCompany}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {feedFilters.map((filter) => {
              const active = activeFilter === filter.value;
              const count = feedItems.filter((item) =>
                matchesFilter(item, filter.value),
              ).length;

              return (
                <button
                  aria-pressed={active}
                  className={cn(
                    "startup-action-label inline-flex h-9 items-center gap-2 border px-3 transition",
                    active
                      ? "border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] text-[var(--app-gold-text)]"
                      : "border-[var(--app-border)] text-[var(--app-muted)] hover:border-[var(--app-border-strong)] hover:text-[var(--app-text)]",
                  )}
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                >
                  {filter.label}
                  <span className="text-[var(--app-subtle)]">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            {leadItem ? (
              <>
                <FeedCard
                  item={leadItem}
                  submissionFormReady={submissionFormReady}
                  variant="lead"
                  onOpenAddBusiness={onOpenAddBusiness}
                  onSelectCompany={handleInspectCompany}
                />
                {restItems.length > 0 ? (
                  <div>
                    {restItems.map((item) => (
                      <FeedCard
                        item={item}
                        key={item.id}
                        submissionFormReady={submissionFormReady}
                        onOpenAddBusiness={onOpenAddBusiness}
                        onSelectCompany={handleInspectCompany}
                      />
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <EmptyFeedState
                submissionFormReady={submissionFormReady}
                onOpenAddBusiness={() => onOpenAddBusiness()}
              />
            )}
          </div>
        </div>
      </div>

      <button
        aria-label="Close feed side panels"
        aria-hidden={!chromeOpen}
        className={cn(
          "absolute inset-0 z-20 bg-[var(--app-bg)] transition-opacity duration-300 ease-out",
          chromeOpen
            ? "pointer-events-auto opacity-55"
            : "pointer-events-none opacity-0",
        )}
        tabIndex={chromeOpen ? 0 : -1}
        type="button"
        onClick={() => {
          setFiltersOpen(false);
          setProfileOpen(false);
        }}
      />

      <div
        aria-hidden={!filtersOpen}
        className={cn(
          "absolute inset-y-0 left-0 z-30 w-[340px] max-w-[calc(100vw-1.5rem)] transition-[opacity,transform] duration-300 ease-out",
          filtersOpen
            ? "translate-x-0 opacity-100"
            : "pointer-events-none -translate-x-[calc(100%+1rem)] opacity-0",
        )}
        inert={!filtersOpen}
      >
        <FilterPanel
          className="h-full border-r border-[var(--app-border)] bg-[var(--app-bg-95)] shadow-[24px_0_90px_var(--app-shadow)]"
          contentClassName="flex-1"
          facets={data.facets}
          state={filterState}
          totalCompanies={data.summary.totalCompanies}
          visibleCompanies={data.summary.visibleCompanies}
          onClearFilters={onClearFilters}
          onToggleArray={onToggleArray}
        />
      </div>

      <div
        aria-hidden={!profileOpen}
        className={cn(
          "absolute inset-y-0 right-0 z-30 w-[420px] max-w-[calc(100vw-1.5rem)] transition-[opacity,transform] duration-300 ease-out",
          profileOpen
            ? "translate-x-0 opacity-100"
            : "pointer-events-none translate-x-[calc(100%+1rem)] opacity-0",
        )}
        inert={!profileOpen}
      >
        <ProfilePanel
          className="h-full border-l border-[var(--app-border)] bg-[var(--app-bg-95)] shadow-[-24px_0_90px_var(--app-shadow)]"
          company={selectedCompany}
          fallbackCompany={profileCompany}
          attentionKey={profileAttentionKey}
          submissionFormReady={submissionFormReady}
          timelineEvents={timelineEvents}
          onAddBusiness={onOpenAddBusiness}
          onClose={handleCloseProfilePanel}
          onOpenFocusedProfile={onOpenFocusedProfile}
        />
      </div>
    </div>
  );
}
