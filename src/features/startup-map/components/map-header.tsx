"use client";

import {
  ChevronDown,
  Copy,
  FileText,
  Plus,
  Search,
  UserRound,
} from "lucide-react";
import { memo } from "react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";
import type { StartupMapView } from "../types";

const viewOptions: {
  label: string;
  value: StartupMapView;
}[] = [
  { label: "Map", value: "map" },
  { label: "Resources", value: "resources" },
];

type MapHeaderProps = {
  className?: string | undefined;
  addBusinessDisabled?: boolean | undefined;
  addBusinessDisabledTitle?: string | undefined;
  copied: boolean;
  q: string;
  view: StartupMapView;
  onOpenAddBusiness: () => void;
  onOpenAdmin: () => void;
  onOpenCommand: () => void;
  onShare: () => void;
  onViewChange: (view: StartupMapView) => void;
};

function ActiveNavCorners() {
  return (
    <>
      <span className="absolute left-0 top-0 size-2 border-l border-t border-[#8ecbff]" />
      <span className="absolute right-0 top-0 size-2 border-r border-t border-[#8ecbff]" />
      <span className="absolute bottom-0 left-0 size-2 border-b border-l border-[#8ecbff]" />
      <span className="absolute bottom-0 right-0 size-2 border-b border-r border-[#8ecbff]" />
    </>
  );
}

function MapHeaderComponent({
  className,
  addBusinessDisabled = false,
  addBusinessDisabledTitle = "Wait until map data finishes loading.",
  copied,
  onOpenAddBusiness,
  onOpenAdmin,
  onOpenCommand,
  onShare,
  onViewChange,
  q,
  view,
}: MapHeaderProps) {
  return (
    <header
      className={cn(
        "flex h-16 shrink-0 items-stretch border-b border-white/10 bg-[#03070d] max-lg:h-auto max-lg:flex-col",
        className,
      )}
    >
      <div className="flex w-[320px] shrink-0 items-center gap-4 border-r border-white/10 px-5 max-xl:w-[260px] max-lg:w-full max-lg:border-b max-lg:border-r-0 max-lg:py-4">
        <div className="relative grid size-9 place-items-center text-[#8ecbff]">
          <span className="absolute inset-0 border border-[#8ecbff]/80" />
          <span className="absolute right-[-3px] top-[-3px] size-3 border-r border-t border-[#8ecbff]/80" />
          <FileText className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="startup-brand truncate text-white">
            STARTUP STATE
            <span className="startup-kicker ml-2 align-middle text-[#8ecbff]">
              MAP
            </span>
          </p>
        </div>
      </div>

      <nav className="flex min-w-0 flex-1 items-center justify-center gap-3 px-5 max-lg:justify-start max-lg:overflow-x-auto max-lg:border-b max-lg:border-white/10 max-lg:py-3">
        {viewOptions.map((option) => {
          const active = view === option.value;

          return (
            <button
              className={[
                "startup-nav-label relative inline-flex h-11 min-w-28 items-center justify-center px-4 transition",
                active ? "text-[#8ecbff]" : "text-slate-400 hover:text-white",
              ].join(" ")}
              key={option.value}
              type="button"
              onClick={() => onViewChange(option.value)}
            >
              {active ? <ActiveNavCorners /> : null}
              {option.label}
            </button>
          );
        })}
      </nav>

      <div className="flex w-[610px] shrink-0 items-center justify-end gap-3 px-5 max-2xl:w-[540px] max-xl:w-[440px] max-lg:w-full max-lg:justify-start max-lg:py-3">
        <button
          className="relative h-10 min-w-0 flex-1 cursor-text border border-white/10 bg-white/[0.04] pl-10 pr-16 text-left text-sm font-medium text-white outline-none transition hover:border-white/20 focus:border-[#5f95c8]"
          data-cursor="text"
          type="button"
          onClick={onOpenCommand}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <span
            className={q ? "block truncate" : "block truncate text-slate-500"}
          >
            {q || "Search companies, founders, sectors"}
          </span>
          <span className="startup-kicker pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
            CMD K
          </span>
        </button>
        <ThemeToggle />
        <button
          aria-label="Add your business"
          className={cn(
            "startup-action-label inline-flex h-10 shrink-0 items-center justify-center gap-2 border px-3 max-xl:px-2",
            addBusinessDisabled
              ? "cursor-not-allowed border-white/10 text-slate-500"
              : "border-[#8ecbff]/60 text-[#8ecbff] transition hover:bg-[#8ecbff]/10",
          )}
          disabled={addBusinessDisabled}
          title={
            addBusinessDisabled ? addBusinessDisabledTitle : "Add your business"
          }
          type="button"
          onClick={() => onOpenAddBusiness()}
        >
          <Plus className="size-4" />
          <span className="max-2xl:hidden">ADD</span>
        </button>
        <button
          aria-label="Copy share link"
          className="grid size-10 shrink-0 place-items-center border border-white/10 text-slate-300 transition hover:border-[#5f95c8] hover:text-white"
          title={copied ? "Copied" : "Copy share link"}
          type="button"
          onClick={onShare}
        >
          <Copy className="size-4" />
        </button>
        <button
          aria-label="Admin menu"
          className={[
            "startup-action-label inline-flex h-10 shrink-0 items-center justify-center gap-2 border px-3 transition max-xl:px-2 max-lg:hidden",
            view === "admin"
              ? "border-[#8ecbff]/80 text-[#8ecbff]"
              : "border-white/10 text-slate-300 hover:border-white/20 hover:text-white",
          ].join(" ")}
          title="Admin menu"
          type="button"
          onClick={onOpenAdmin}
        >
          <UserRound className="size-4" />
          <span className="max-xl:hidden">ADMIN</span>
          <ChevronDown className="size-4 text-slate-500" />
        </button>
      </div>
    </header>
  );
}

export const MapHeader = memo(MapHeaderComponent);
