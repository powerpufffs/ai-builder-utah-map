"use client";

import { ChevronDown, FileText, Plus, Search, UserRound } from "lucide-react";
import { memo } from "react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";
import type { StartupMapView } from "../types";

const viewOptions: {
  label: string;
  value: StartupMapView;
}[] = [
  { label: "Map", value: "map" },
  { label: "Feed", value: "feed" },
  { label: "Resources", value: "resources" },
];

type MapHeaderProps = {
  className?: string | undefined;
  addBusinessDisabled?: boolean | undefined;
  addBusinessDisabledTitle?: string | undefined;
  q: string;
  view: StartupMapView;
  onOpenAddBusiness: () => void;
  onOpenAdmin: () => void;
  onOpenCommand: () => void;
  onViewChange: (view: StartupMapView) => void;
};

function MapHeaderComponent({
  className,
  addBusinessDisabled = false,
  addBusinessDisabledTitle = "Wait until map data finishes loading.",
  onOpenAddBusiness,
  onOpenAdmin,
  onOpenCommand,
  onViewChange,
  q,
  view,
}: MapHeaderProps) {
  return (
    <header
      className={cn(
        "relative flex h-16 shrink-0 items-center border-b border-white/10 bg-[#03070d] px-5 max-lg:h-auto max-lg:flex-col max-lg:items-stretch max-lg:px-0",
        className,
      )}
    >
      <div className="flex min-w-[250px] shrink-0 items-center gap-4 pr-6 max-xl:min-w-[220px] max-lg:w-full max-lg:border-b max-lg:border-white/10 max-lg:px-5 max-lg:py-4">
        <div className="relative grid size-9 place-items-center border border-white/10 text-[var(--app-text-soft)]">
          <FileText className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="startup-brand truncate text-[var(--app-text)]">
            Utah Startups
          </p>
        </div>
      </div>

      <nav className="flex min-w-0 flex-1 items-center justify-center gap-6 px-5 xl:absolute xl:left-1/2 xl:top-1/2 xl:flex-none xl:-translate-x-1/2 xl:-translate-y-1/2 max-lg:justify-center max-lg:overflow-x-auto max-lg:border-b max-lg:border-white/10 max-lg:py-3">
        {viewOptions.map((option) => {
          const active =
            view === option.value ||
            (option.value === "map" && view === "timeline");

          return (
            <button
              className={[
                "startup-nav-label relative inline-flex h-10 items-center justify-center whitespace-nowrap border-b-2 px-0.5 transition",
                active
                  ? "border-[var(--app-text)] text-[var(--app-text)]"
                  : "border-transparent text-[var(--app-muted)] hover:text-[var(--app-text-soft)]",
              ].join(" ")}
              key={option.value}
              type="button"
              onClick={() => onViewChange(option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </nav>

      <div className="ml-auto flex min-w-0 shrink-0 items-center justify-end gap-3 pl-6 max-lg:w-full max-lg:justify-start max-lg:px-5 max-lg:py-3">
        <button
          className="relative h-10 w-[300px] max-w-[28vw] cursor-text border border-white/10 bg-white/[0.04] pl-10 pr-16 text-left text-sm font-medium text-[var(--app-text)] outline-none transition hover:border-white/20 focus:border-[var(--app-border-strong)] max-xl:w-[250px] max-lg:w-full max-lg:max-w-none"
          data-cursor="text"
          type="button"
          onClick={onOpenCommand}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <span
            className={q ? "block truncate" : "block truncate text-slate-500"}
          >
            {q || "Search companies, resources, sectors"}
          </span>
          <span className="startup-kicker pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
            ⌘K
          </span>
        </button>
        <ThemeToggle />
        <button
          aria-label="Add your business"
          className={cn(
            "startup-action-label inline-flex h-10 shrink-0 items-center justify-center gap-2 border px-3 max-xl:px-2",
            addBusinessDisabled
              ? "cursor-not-allowed border-white/10 text-slate-500"
              : "border-white/10 text-[var(--app-text-soft)] transition hover:border-white/20 hover:bg-white/[0.04] hover:text-[var(--app-text)]",
          )}
          disabled={addBusinessDisabled}
          title={
            addBusinessDisabled ? addBusinessDisabledTitle : "Add your business"
          }
          type="button"
          onClick={() => onOpenAddBusiness()}
        >
          <Plus className="size-4" />
          <span className="max-2xl:hidden">Add</span>
        </button>
        <button
          aria-label="Admin menu"
          className={[
            "startup-action-label inline-flex h-10 shrink-0 items-center justify-center gap-2 border px-3 transition max-xl:px-2 max-lg:hidden",
            view === "admin"
              ? "border-[var(--app-border-strong)] text-[var(--app-text)]"
              : "border-white/10 text-slate-300 hover:border-white/20 hover:text-white",
          ].join(" ")}
          title="Admin menu"
          type="button"
          onClick={onOpenAdmin}
        >
          <UserRound className="size-4" />
          <span className="max-xl:hidden">Admin</span>
          <ChevronDown className="size-4 text-slate-500" />
        </button>
      </div>
    </header>
  );
}

export const MapHeader = memo(MapHeaderComponent);
