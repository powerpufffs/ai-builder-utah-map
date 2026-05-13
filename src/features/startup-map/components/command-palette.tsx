"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import {
  CalendarClock,
  Clock3,
  Copy,
  FilePlus2,
  FilterX,
  Map,
  Network,
  Newspaper,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CommandPaletteFilterGroups } from "./command-palette-filter-groups";
import type { StartupMapFilterKey } from "../filter-options";
import type {
  StartupMapCompany,
  StartupMapResponse,
  StartupMapView,
} from "../types";
import type { StartupMapUrlState } from "../url-state";

type CommandPaletteProps = {
  activeCompanySlug: string | null;
  activeFilters: Pick<StartupMapUrlState, StartupMapFilterKey>;
  companies: StartupMapCompany[];
  facets: StartupMapResponse["facets"];
  open: boolean;
  query: string;
  view: StartupMapView;
  year: number;
  addBusinessDisabled?: boolean | undefined;
  onAddBusiness: () => void;
  onClearFilters: () => void;
  onCopyShare: () => void;
  onOpenChange: (open: boolean) => void;
  onResetCamera: () => void;
  onSearchSubmit: (query: string) => void;
  onSelectCompany: (slug: string) => void;
  onToggleFacet: (key: StartupMapFilterKey, slug: string) => void;
  onViewChange: (view: StartupMapView) => void;
  onYearChange: (year: number) => void;
};

const viewActions: Array<{
  icon: LucideIcon;
  label: string;
  value: StartupMapView;
}> = [
  { icon: Map, label: "Open map view", value: "map" },
  { icon: Newspaper, label: "Open feed view", value: "feed" },
  { icon: Clock3, label: "Open timeline view", value: "timeline" },
  { icon: Network, label: "Open graph view", value: "graph" },
  { icon: UserRound, label: "Open profiles view", value: "profiles" },
  { icon: ShieldCheck, label: "Open admin workspace", value: "admin" },
];

const yearActions = [2026, 2020, 2015, 2010, 2000, 1990];

function formatViewLabel(view: StartupMapView) {
  return view.charAt(0).toUpperCase() + view.slice(1);
}

function locationLabel(company: StartupMapCompany) {
  return [company.city, company.county, company.state]
    .filter(Boolean)
    .join(", ");
}

function companyKeywords(company: StartupMapCompany) {
  return [
    company.name,
    company.city,
    company.county,
    company.stage?.name,
    ...company.sectors.map((sector) => sector.name),
  ].filter((value): value is string => Boolean(value));
}

function CommandIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="startup-command-icon">
      <Icon className="size-4" />
    </span>
  );
}

function CommandShortcut({ children }: { children: string }) {
  return <span className="startup-command-shortcut">{children}</span>;
}

function SelectedCommandState() {
  return <span aria-hidden className="startup-command-state" />;
}

function CompanyMark({ company }: { company: StartupMapCompany }) {
  const initials = company.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <span className="startup-command-company-mark">
      {initials || company.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function CommandPalette({
  activeCompanySlug,
  activeFilters,
  addBusinessDisabled = false,
  companies,
  facets,
  onAddBusiness,
  onClearFilters,
  onCopyShare,
  onOpenChange,
  onResetCamera,
  onSearchSubmit,
  onSelectCompany,
  onToggleFacet,
  onViewChange,
  onYearChange,
  open,
  query,
  view,
  year,
}: CommandPaletteProps) {
  const [search, setSearch] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const trimmedSearch = search.trim();
  const selectedCompany = useMemo(
    () => companies.find((company) => company.slug === activeCompanySlug),
    [activeCompanySlug, companies],
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== "k" ||
        (!event.metaKey && !event.ctrlKey)
      ) {
        return;
      }

      event.preventDefault();
      setSearch(query);
      onOpenChange(!open);
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onOpenChange, open, query]);

  useLayoutEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [search]);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setSearch(query);
    }

    onOpenChange(nextOpen);
  }

  function runCommand(command: () => void) {
    command();
    handleOpenChange(false);
  }

  function handleSearchSubmit() {
    if (!trimmedSearch) {
      return;
    }

    runCommand(() => onSearchSubmit(trimmedSearch));
  }

  function renderCompanyItems() {
    return companies.map((company) => (
      <Command.Item
        key={company.id}
        keywords={companyKeywords(company)}
        value={`Company ${company.name}`}
        onSelect={() => runCommand(() => onSelectCompany(company.slug))}
      >
        <CompanyMark company={company} />
        <div className="min-w-0 flex-1">
          <p>{company.name}</p>
          <span>
            {[
              company.stage?.name,
              company.sectors[0]?.name,
              locationLabel(company),
            ]
              .filter(Boolean)
              .join(" / ") || "Utah startup"}
          </span>
        </div>
        {company.slug === activeCompanySlug ? <SelectedCommandState /> : null}
      </Command.Item>
    ));
  }

  return (
    <Command.Dialog
      className="startup-command"
      contentClassName="startup-command-content"
      label="Startup State command menu"
      loop
      open={open}
      overlayClassName="startup-command-overlay"
      shouldFilter
      onOpenChange={handleOpenChange}
    >
      <div className="startup-command-scanline" />
      <div className="startup-command-grid" />
      <DialogPrimitive.Title className="sr-only">
        Startup State command menu
      </DialogPrimitive.Title>
      <DialogPrimitive.Description className="sr-only">
        Search companies and resources, switch views, apply investor filters,
        and run map actions.
      </DialogPrimitive.Description>

      <div className="startup-command-header">
        <Search className="size-5 text-[#5f95c8]" />
        <Command.Input
          placeholder="Jump to a company, resource, view, filter, or workflow"
          value={search}
          onValueChange={setSearch}
        />
        <button
          aria-label="Close command menu"
          className="startup-command-close"
          type="button"
          onClick={() => handleOpenChange(false)}
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="startup-command-context">
        <span>{formatViewLabel(view)}</span>
        <span>{year}</span>
        <span>{companies.length.toLocaleString()} visible companies</span>
        {selectedCompany ? <span>{selectedCompany.name}</span> : null}
      </div>

      <Command.List ref={listRef} className="startup-command-list">
        <Command.Empty>
          <div className="startup-command-empty">
            <Sparkles className="size-5 text-[#8ecbff]" />
            <div>
              <p>No command match</p>
              <span>Try a company name, county, sector, or view.</span>
            </div>
          </div>
        </Command.Empty>

        {trimmedSearch ? (
          <>
            <Command.Group heading="Companies">
              {renderCompanyItems()}
            </Command.Group>

            <Command.Group heading="Search" forceMount>
              <Command.Item
                forceMount
                value={`search ${trimmedSearch}`}
                onSelect={handleSearchSubmit}
              >
                <CommandIcon icon={Search} />
                <div className="min-w-0 flex-1">
                  <p>Search map for {trimmedSearch}</p>
                  <span>
                    Filter visible companies and keep the URL shareable.
                  </span>
                </div>
                <CommandShortcut>Enter</CommandShortcut>
              </Command.Item>
            </Command.Group>
          </>
        ) : null}

        <Command.Group heading="Navigation">
          {viewActions.map((action) => (
            <Command.Item
              key={action.value}
              keywords={[action.value, "view", "navigate"]}
              value={action.label}
              onSelect={() => runCommand(() => onViewChange(action.value))}
            >
              <CommandIcon icon={action.icon} />
              <div className="min-w-0 flex-1">
                <p>{action.label}</p>
                <span>
                  {view === action.value
                    ? "Current workspace"
                    : `Switch to ${action.value}`}
                </span>
              </div>
              {view === action.value ? <SelectedCommandState /> : null}
            </Command.Item>
          ))}
        </Command.Group>

        <Command.Group heading="Actions">
          <Command.Item
            disabled={addBusinessDisabled}
            keywords={["submit", "business", "company", "intake"]}
            value="Add missing business"
            onSelect={() => runCommand(onAddBusiness)}
          >
            <CommandIcon icon={FilePlus2} />
            <div className="min-w-0 flex-1">
              <p>Add missing business</p>
              <span>
                {addBusinessDisabled
                  ? "Wait for map data to finish loading."
                  : "Open the self-service submission flow."}
              </span>
            </div>
          </Command.Item>
          <Command.Item
            keywords={["share", "link", "copy", "url"]}
            value="Copy share link"
            onSelect={() => runCommand(onCopyShare)}
          >
            <CommandIcon icon={Copy} />
            <div className="min-w-0 flex-1">
              <p>Copy share link</p>
              <span>Preserve the current filters and selection.</span>
            </div>
          </Command.Item>
          <Command.Item
            keywords={["clear", "reset", "filters", "search"]}
            value="Clear filters and search"
            onSelect={() => runCommand(onClearFilters)}
          >
            <CommandIcon icon={FilterX} />
            <div className="min-w-0 flex-1">
              <p>Clear filters and search</p>
              <span>Return to the full Utah startup map.</span>
            </div>
          </Command.Item>
          <Command.Item
            keywords={["camera", "reset", "map", "utah"]}
            value="Reset map camera"
            onSelect={() => runCommand(onResetCamera)}
          >
            <CommandIcon icon={Map} />
            <div className="min-w-0 flex-1">
              <p>Reset map camera</p>
              <span>Recenter on the Utah startup corridor.</span>
            </div>
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Timeline">
          {yearActions.map((yearAction) => (
            <Command.Item
              key={yearAction}
              keywords={["timeline", "history", String(yearAction)]}
              value={`Show timeline year ${yearAction}`}
              onSelect={() =>
                runCommand(() => {
                  onViewChange("timeline");
                  onYearChange(yearAction);
                })
              }
            >
              <CommandIcon icon={CalendarClock} />
              <div className="min-w-0 flex-1">
                <p>Show {yearAction}</p>
                <span>Jump the timeline scrubber to {yearAction}.</span>
              </div>
              {year === yearAction ? <SelectedCommandState /> : null}
            </Command.Item>
          ))}
        </Command.Group>

        <CommandPaletteFilterGroups
          activeFilters={activeFilters}
          facets={facets}
          onRun={runCommand}
          onToggleFacet={onToggleFacet}
        />

        {trimmedSearch ? null : (
          <Command.Group heading="Companies">
            {renderCompanyItems()}
          </Command.Group>
        )}
      </Command.List>

      <div className="startup-command-footer">
        <span>↑↓ Navigate</span>
        <span>Enter Select</span>
        <span>Esc Close</span>
      </div>
    </Command.Dialog>
  );
}
