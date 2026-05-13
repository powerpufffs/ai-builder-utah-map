"use client";

import { Compass, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import { resourceJourneys } from "../resource-journeys";
import {
  resourceOptionLabels,
  type ResourceSelection,
} from "../resource-taxonomy";

const defaultResourceJourney = resourceJourneys[0]!;
const resourceSelectionDimensions = [
  "context",
  "intent",
  "location",
  "sector",
  "stage",
] as const satisfies readonly (keyof ResourceSelection)[];

type ResourcesJourneyLauncherProps = {
  onApplyJourney: (selection: ResourceSelection) => void;
};

function selectionLabels(selection: ResourceSelection) {
  return resourceSelectionDimensions.flatMap((dimension) =>
    selection[dimension].map(
      (value) => resourceOptionLabels[dimension][value] ?? value,
    ),
  );
}

export function ResourcesJourneyLauncher({
  onApplyJourney,
}: ResourcesJourneyLauncherProps) {
  const [open, setOpen] = useState(false);
  const [activeJourneyId, setActiveJourneyId] = useState(
    defaultResourceJourney.id,
  );
  const activeJourney = useMemo(
    () =>
      resourceJourneys.find((journey) => journey.id === activeJourneyId) ??
      defaultResourceJourney,
    [activeJourneyId],
  );
  const activeLabels = selectionLabels(activeJourney.selection);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-end gap-4 max-sm:bottom-4 max-sm:right-4">
      {open ? (
        <section className="w-[420px] max-w-[calc(100vw-2rem)] border border-[var(--app-cyan-border)] bg-[var(--app-bg-95)] shadow-2xl shadow-[var(--app-shadow)] backdrop-blur">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--app-border)] px-4 py-4">
            <div>
              <p className="startup-kicker text-[var(--app-gold-text)]">
                Guided journeys
              </p>
              <h2 className="mt-1 font-heading text-lg font-semibold text-[var(--app-text)]">
                Help me find the right path
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--app-muted)]">
                Pick a fast “I want to...” journey. When you finish, Resources
                sets the filters and refreshes the ranked resources and
                companies.
              </p>
            </div>
            <button
              aria-label="Close guided journeys"
              className="grid size-9 shrink-0 place-items-center border border-[var(--app-border)] text-[var(--app-muted)] transition hover:border-[var(--app-border-strong)] hover:text-[var(--app-text)]"
              type="button"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid max-h-[56vh] overflow-y-auto lg:grid-cols-[minmax(0,1fr)_180px]">
            <div className="space-y-2 border-r border-[var(--app-border)] p-3 max-lg:border-b max-lg:border-r-0">
              {resourceJourneys.map((journey) => {
                const active = journey.id === activeJourney.id;

                return (
                  <button
                    className={[
                      "w-full border px-3 py-3 text-left transition",
                      active
                        ? "border-[var(--app-gold-border)] bg-[var(--app-gold-soft)]"
                        : "border-[var(--app-border)] bg-[var(--app-panel-soft)] hover:border-[var(--app-cyan-border)] hover:bg-[var(--app-panel)]",
                    ].join(" ")}
                    key={journey.id}
                    type="button"
                    onClick={() => setActiveJourneyId(journey.id)}
                  >
                    <p className="startup-section-title text-[var(--app-text)]">
                      {journey.label}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--app-muted)]">
                      {journey.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="p-4">
              <div className="inline-flex items-center gap-2 border border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] px-2 py-1 text-[var(--app-gold-text)]">
                <Sparkles className="size-3.5" />
                <span className="startup-kicker">Journey preview</span>
              </div>
              <p className="mt-4 text-sm leading-6 text-[var(--app-text-soft)]">
                {activeJourney.outcome}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {activeLabels.map((label) => (
                  <span
                    className="startup-kicker border border-[var(--app-border)] bg-[var(--app-panel)] px-2 py-1 text-[var(--app-text-soft)]"
                    key={label}
                  >
                    {label}
                  </span>
                ))}
              </div>
              <button
                className="startup-action-label mt-5 inline-flex h-11 w-full items-center justify-center gap-2 border border-[var(--app-gold-border)] bg-[var(--app-gold-soft)] px-3 text-[var(--app-gold-text)] transition hover:bg-[var(--app-gold-soft)]"
                type="button"
                onClick={() => {
                  onApplyJourney(activeJourney.selection);
                  setOpen(false);
                }}
              >
                Finish journey
                <Compass className="size-4" />
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <button
        aria-expanded={open}
        aria-label="Open guided resource journeys"
        className="group relative grid size-20 place-items-center rounded-full border border-[var(--app-gold-border)] bg-[var(--app-bg-95)] text-[var(--app-gold-text)] shadow-2xl shadow-[var(--app-shadow)] transition hover:scale-105 hover:bg-[var(--app-panel-strong)] max-sm:size-16"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="absolute inset-[-6px] rounded-full border border-[var(--app-gold-border)] opacity-70 transition group-hover:inset-[-10px] group-hover:opacity-100" />
        <span className="startup-kicker relative text-center leading-4">
          Help
          <br />
          me
        </span>
      </button>
    </div>
  );
}
