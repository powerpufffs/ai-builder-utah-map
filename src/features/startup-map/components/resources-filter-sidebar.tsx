"use client";

import {
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
} from "lucide-react";
import {
  resourceChipGroups,
  type ResourceSelection,
  type ResourceSelectionDimension,
} from "../resource-taxonomy";

type ResourcesFilterSidebarProps = {
  open: boolean;
  selection: ResourceSelection;
  onClearSelection: () => void;
  onOpenChange: (open: boolean) => void;
  onToggleSelection: (
    dimension: ResourceSelectionDimension,
    value: string,
    activeValues: string[],
  ) => void;
};

function countActiveSelections(selection: ResourceSelection) {
  return resourceChipGroups.reduce(
    (total, group) => total + selection[group.dimension].length,
    0,
  );
}

function firstUnansweredGroupIndex(selection: ResourceSelection) {
  const index = resourceChipGroups.findIndex(
    (group) => selection[group.dimension].length === 0,
  );

  return index === -1 ? resourceChipGroups.length : index;
}

function ChipGroup({
  dimension,
  onToggleSelection,
  options,
  prompt,
  selection,
}: {
  dimension: ResourceSelectionDimension;
  options: (typeof resourceChipGroups)[number]["options"];
  prompt: string;
  selection: ResourceSelection;
  onToggleSelection: ResourcesFilterSidebarProps["onToggleSelection"];
}) {
  const activeValues = selection[dimension];

  return (
    <section className="border border-[var(--app-border)] bg-[var(--app-bg-70)] p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <p className="text-xs leading-5 text-[var(--app-subtle)]">{prompt}</p>
        <p className="startup-kicker text-[var(--app-subtle)]">
          {activeValues.length}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = activeValues.includes(option.slug);

          return (
            <button
              aria-pressed={active}
              className={[
                "startup-action-label border px-3 py-2 text-left transition",
                active
                  ? "border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] text-[var(--app-gold-text)]"
                  : "border-[var(--app-border)] bg-[var(--app-panel-soft)] text-[var(--app-muted)] hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]",
              ].join(" ")}
              key={option.slug}
              title={option.description}
              type="button"
              onClick={() =>
                onToggleSelection(dimension, option.slug, activeValues)
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ResourceFilterSidebar({
  onClearSelection,
  onOpenChange,
  onToggleSelection,
  open,
  selection,
}: ResourcesFilterSidebarProps) {
  const activeCount = countActiveSelections(selection);
  const firstUnansweredIndex = firstUnansweredGroupIndex(selection);
  const currentStep = Math.min(
    resourceChipGroups.length,
    firstUnansweredIndex + 1,
  );

  if (!open) {
    return (
      <aside className="self-start border border-[var(--app-border)] bg-[var(--app-bg-80)] p-3 xl:sticky xl:top-6">
        <button
          aria-label="Open resource filters"
          className="grid size-11 place-items-center border border-[var(--app-gold-border)] text-[var(--app-gold-text)] transition hover:bg-[var(--app-gold-soft)]"
          type="button"
          onClick={() => onOpenChange(true)}
        >
          <PanelLeftOpen className="size-4" />
        </button>
        <div className="mt-4 grid gap-2">
          {resourceChipGroups.map((group, index) => {
            const answered = selection[group.dimension].length > 0;
            const active = index === firstUnansweredIndex;

            return (
              <div
                className={[
                  "grid size-10 place-items-center border font-mono text-xs",
                  answered
                    ? "border-[var(--app-cyan-border)] bg-[var(--app-cyan-soft)] text-[var(--app-gold-text)]"
                    : active
                      ? "border-[var(--app-gold-border)] text-[var(--app-gold-text)]"
                      : "border-[var(--app-border)] text-[var(--app-subtle)]",
                ].join(" ")}
                key={group.dimension}
                title={group.label}
              >
                {index + 1}
              </div>
            );
          })}
        </div>
        <p className="startup-kicker mt-4 text-center text-[var(--app-subtle)]">
          {currentStep}/{resourceChipGroups.length}
        </p>
      </aside>
    );
  }

  return (
    <aside className="self-start border border-[var(--app-border)] bg-[var(--app-bg-80)] xl:sticky xl:top-6">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--app-border)] px-4 py-4">
        <div>
          <p className="startup-kicker text-[var(--app-gold-text)]">
            Guided filters
          </p>
          <p className="mt-1 font-mono text-xs uppercase text-[var(--app-muted)]">
            Step {currentStep} of {resourceChipGroups.length}
          </p>
          <p className="mt-2 text-xs leading-5 text-[var(--app-subtle)]">
            Answer one question at a time. The next lens appears when the
            current one has signal.
          </p>
        </div>
        <button
          aria-label="Collapse resource filters"
          className="grid size-9 shrink-0 place-items-center border border-[var(--app-border)] text-[var(--app-muted)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
          type="button"
          onClick={() => onOpenChange(false)}
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>

      <div className="border-b border-[var(--app-border)] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <p className="startup-kicker text-[var(--app-subtle)]">
            {activeCount} selections
          </p>
          <p className="startup-kicker text-[var(--app-gold-text)]">
            {resourceChipGroups.length} steps
          </p>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {resourceChipGroups.map((group, index) => {
            const answered = selection[group.dimension].length > 0;
            const active = index === firstUnansweredIndex;

            return (
              <span
                className={[
                  "h-1.5",
                  answered
                    ? "bg-[var(--app-gold-fill)]"
                    : active
                      ? "bg-[var(--app-cyan-fill)]"
                      : "bg-white/10",
                ].join(" ")}
                key={group.dimension}
                title={`${index + 1}. ${group.label}`}
              />
            );
          })}
        </div>
      </div>

      <div className="space-y-3 p-4">
        {resourceChipGroups.map((group, index) => {
          if (index !== firstUnansweredIndex) {
            return null;
          }

          return (
            <div className="relative" key={group.dimension}>
              <div className="mb-2 flex items-center gap-2">
                <span className="grid size-7 place-items-center border border-[var(--app-gold-border)] font-mono text-xs text-[var(--app-gold-text)]">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="startup-kicker text-[var(--app-text-soft)]">
                    {group.label}
                  </p>
                </div>
                <ChevronRight className="ml-auto size-4 text-[var(--app-gold-text)]" />
              </div>
              <ChipGroup
                dimension={group.dimension}
                options={group.options}
                prompt={group.prompt}
                selection={selection}
                onToggleSelection={onToggleSelection}
              />
            </div>
          );
        })}

        <button
          className="startup-action-label inline-flex h-10 w-full items-center justify-center gap-2 border border-[var(--app-border)] px-3 text-[var(--app-text-soft)] transition hover:border-[var(--app-cyan-border)] hover:text-[var(--app-text)]"
          type="button"
          onClick={onClearSelection}
        >
          <RotateCcw className="size-4" />
          Clear guided filters
        </button>
      </div>
    </aside>
  );
}
