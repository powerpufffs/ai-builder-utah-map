"use client";

import { Command } from "cmdk";
import {
  Building2,
  CalendarClock,
  Clock3,
  Map,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { StartupMapFilterKey } from "../filter-options";
import type { StartupMapResponse } from "../types";
import type { StartupMapUrlState } from "../url-state";

type CommandPaletteFilterGroupsProps = {
  activeFilters: Pick<StartupMapUrlState, StartupMapFilterKey>;
  facets: StartupMapResponse["facets"];
  onRun: (command: () => void) => void;
  onToggleFacet: (key: StartupMapFilterKey, slug: string) => void;
};

type FacetItemProps = {
  active: boolean;
  count: number;
  disabled?: boolean;
  icon: LucideIcon;
  keywords: string[];
  label: string;
  meta: string;
  value: string;
  onSelect: () => void;
};

function CommandIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="startup-command-icon">
      <Icon className="size-4" />
    </span>
  );
}

function SelectedCommandState() {
  return <span aria-hidden className="startup-command-state" />;
}

function FacetCommandItem({
  active,
  count,
  disabled = false,
  icon,
  keywords,
  label,
  meta,
  onSelect,
  value,
}: FacetItemProps) {
  return (
    <Command.Item
      disabled={disabled}
      keywords={keywords}
      value={value}
      onSelect={onSelect}
    >
      <CommandIcon icon={icon} />
      <div className="min-w-0 flex-1">
        <p>{label}</p>
        <span>
          {meta} /{" "}
          {disabled && count === 0
            ? "data pending"
            : `${count.toLocaleString()} companies`}
        </span>
      </div>
      {active ? <SelectedCommandState /> : null}
    </Command.Item>
  );
}

export function CommandPaletteFilterGroups({
  activeFilters,
  facets,
  onRun,
  onToggleFacet,
}: CommandPaletteFilterGroupsProps) {
  return (
    <>
      <Command.Group heading="Investor filters">
        {facets.signals.map((facet) => (
          <FacetCommandItem
            active={activeFilters.signal.includes(facet.slug)}
            count={facet.count}
            icon={Sparkles}
            key={facet.slug}
            keywords={["signal", "investor", facet.label]}
            label={facet.label}
            meta="Signal"
            value={`Signal ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("signal", facet.slug))}
          />
        ))}
      </Command.Group>

      <Command.Group heading="Headcount">
        {facets.headcounts.map((facet) => (
          <FacetCommandItem
            active={activeFilters.headcount.includes(facet.slug)}
            count={facet.count}
            disabled={facet.count === 0}
            icon={Building2}
            key={facet.slug}
            keywords={["headcount", "employees", "team", facet.label]}
            label={`${facet.label} employees`}
            meta="Headcount"
            value={`Headcount ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("headcount", facet.slug))}
          />
        ))}
      </Command.Group>

      <Command.Group heading="Company maturity">
        {facets.lifecycles.map((facet) => (
          <FacetCommandItem
            active={activeFilters.lifecycle.includes(facet.slug)}
            count={facet.count}
            disabled={facet.count === 0}
            icon={Clock3}
            key={`lifecycle-${facet.slug}`}
            keywords={["lifecycle", "maturity", "investor", facet.label]}
            label={facet.label}
            meta="Lifecycle"
            value={`Lifecycle ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("lifecycle", facet.slug))}
          />
        ))}
        {facets.founded.map((facet) => (
          <FacetCommandItem
            active={activeFilters.founded.includes(facet.slug)}
            count={facet.count}
            disabled={facet.count === 0}
            icon={Clock3}
            key={`founded-${facet.slug}`}
            keywords={["founded", "maturity", "investor", facet.label]}
            label={facet.label}
            meta="Founded"
            value={`Founded ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("founded", facet.slug))}
          />
        ))}
      </Command.Group>

      <Command.Group heading="Financial metrics">
        {facets.revenue.map((facet) => (
          <FacetCommandItem
            active={activeFilters.revenue.includes(facet.slug)}
            count={facet.count}
            disabled={facet.count === 0}
            icon={CalendarClock}
            key={`revenue-${facet.slug}`}
            keywords={["revenue", "vc", "investor", "financial", facet.label]}
            label={facet.label}
            meta="Revenue"
            value={`Revenue ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("revenue", facet.slug))}
          />
        ))}
        {facets.funding.map((facet) => (
          <FacetCommandItem
            active={activeFilters.funding.includes(facet.slug)}
            count={facet.count}
            disabled={facet.count === 0}
            icon={CalendarClock}
            key={`funding-${facet.slug}`}
            keywords={["funding", "vc", "investor", "financial", facet.label]}
            label={facet.label}
            meta="Funding"
            value={`Funding ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("funding", facet.slug))}
          />
        ))}
      </Command.Group>

      <Command.Group heading="Sectors">
        {facets.sectors.map((facet) => (
          <FacetCommandItem
            active={activeFilters.sector.includes(facet.slug)}
            count={facet.count}
            icon={Building2}
            key={facet.slug}
            keywords={["sector", facet.label]}
            label={facet.label}
            meta="Sector"
            value={`Sector ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("sector", facet.slug))}
          />
        ))}
      </Command.Group>

      <Command.Group heading="Counties">
        {facets.counties.map((facet) => (
          <FacetCommandItem
            active={activeFilters.county.includes(facet.slug)}
            count={facet.count}
            icon={Map}
            key={facet.slug}
            keywords={["county", facet.label]}
            label={facet.label}
            meta="County"
            value={`County ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("county", facet.slug))}
          />
        ))}
      </Command.Group>

      <Command.Group heading="Stages">
        {facets.stages.map((facet) => (
          <FacetCommandItem
            active={activeFilters.stage.includes(facet.slug)}
            count={facet.count}
            icon={Clock3}
            key={facet.slug}
            keywords={["stage", facet.label]}
            label={facet.label}
            meta="Stage"
            value={`Stage ${facet.label}`}
            onSelect={() => onRun(() => onToggleFacet("stage", facet.slug))}
          />
        ))}
      </Command.Group>
    </>
  );
}
