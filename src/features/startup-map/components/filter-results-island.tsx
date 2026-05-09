"use client";

import { Building2, MapPin, SearchX } from "lucide-react";
import { memo } from "react";
import { cn } from "@/lib/utils";
import type { StartupMapCompany } from "../types";

type FilterResultsIslandProps = {
  className?: string | undefined;
  companies: StartupMapCompany[];
  selectedSlug: string | null;
  totalCompanies: number;
  onSelectCompany: (companySlug: string) => void;
};

function companyLocation(company: StartupMapCompany) {
  return [company.city, company.county].filter(Boolean).join(", ") || "Utah";
}

function companySignal(company: StartupMapCompany) {
  return [company.stage?.name, company.sectors[0]?.name, company.employeeBand]
    .filter(Boolean)
    .join(" / ");
}

function FilterResultsIslandComponent({
  className,
  companies,
  onSelectCompany,
  selectedSlug,
  totalCompanies,
}: FilterResultsIslandProps) {
  const hasResults = companies.length > 0;

  return (
    <aside
      className={cn(
        "pointer-events-auto flex max-h-full min-h-0 flex-col overflow-hidden rounded-lg border border-white/15 bg-[#050b12]/88 shadow-[0_12px_40px_rgb(0_0_0/22%)] backdrop-blur-xl",
        className,
      )}
      data-testid="filter-results-island"
    >
      <div className="shrink-0 border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="startup-kicker text-[#5f95c8]">Matching companies</p>
            <p className="startup-meta mt-1 text-[#8ecbff]">
              {companies.length.toLocaleString()} /{" "}
              {totalCompanies.toLocaleString()}
            </p>
          </div>
          <Building2 className="size-4 text-slate-400" />
        </div>
      </div>

      {hasResults ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <div className="space-y-2">
            {companies.map((company) => {
              const active = company.slug === selectedSlug;
              const signal = companySignal(company);

              return (
                <button
                  className={[
                    "group w-full border px-3 py-3 text-left transition",
                    active
                      ? "border-[#8ecbff]/80 bg-[#8ecbff]/10"
                      : "border-white/10 bg-white/[0.035] hover:border-[#5f95c8]/70 hover:bg-[#5f95c8]/10",
                  ].join(" ")}
                  data-testid={`filter-result-company-${company.slug}`}
                  key={company.id}
                  type="button"
                  onClick={() => onSelectCompany(company.slug)}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "startup-section-title truncate",
                          active ? "text-[#8ecbff]" : "text-slate-100",
                        )}
                      >
                        {company.name}
                      </p>
                      <p className="startup-body-compact mt-1 line-clamp-2 text-slate-400">
                        {signal || "Profile details pending"}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "startup-kicker shrink-0 border px-2 py-1",
                        active
                          ? "border-[#8ecbff]/60 text-[#8ecbff]"
                          : "border-white/10 text-slate-500",
                      )}
                    >
                      Fly
                    </span>
                  </div>
                  <div className="startup-meta mt-2 flex min-w-0 items-center gap-1.5 text-slate-500">
                    <MapPin className="size-3 shrink-0" />
                    <span className="truncate">{companyLocation(company)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid min-h-40 place-items-center px-5 py-7 text-center">
          <div>
            <SearchX className="mx-auto size-5 text-[#a9bed3]" />
            <p className="startup-section-title mt-3 text-slate-200">
              No matching companies
            </p>
            <p className="startup-body-compact mt-2 text-slate-500">
              Loosen a filter to bring companies back into focus.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}

export const FilterResultsIsland = memo(FilterResultsIslandComponent);
