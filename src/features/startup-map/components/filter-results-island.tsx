"use client";

import { Building2, SearchX } from "lucide-react";
import Image from "next/image";
import { memo, useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import type { StartupMapCompany } from "../types";

type FilterResultsIslandProps = {
  className?: string | undefined;
  companies: StartupMapCompany[];
  selectedSlug: string | null;
  totalCompanies: number;
  onSelectCompany: (companySlug: string) => void;
};

function companySignal(company: StartupMapCompany) {
  return [company.stage?.name, company.sectors[0]?.name, company.employeeBand]
    .filter(Boolean)
    .join(" / ");
}

function mapLogoSrc(logoUrl: string | null) {
  return logoUrl ? `/api/map/logo?url=${encodeURIComponent(logoUrl)}` : null;
}

function CompanyCardLogo({
  alt,
  logoUrl,
}: {
  alt: string;
  logoUrl: string | null;
}) {
  const proxied = mapLogoSrc(logoUrl);
  const [failed, setFailed] = useState(false);
  const handleError = useCallback(() => setFailed(true), []);

  if (!proxied || failed) {
    return (
      <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-white/10 bg-white/[0.04]">
        <Building2 aria-hidden className="size-4 text-slate-600" />
      </div>
    );
  }

  return (
    <div className="relative size-9 shrink-0 overflow-hidden rounded-sm border border-white/10 bg-white/[0.06]">
      <Image
        alt={alt}
        className="object-contain p-2"
        fill
        sizes="36px"
        src={proxied}
        unoptimized
        onError={handleError}
      />
    </div>
  );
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
        "pointer-events-auto flex min-h-0 w-full min-w-0 flex-col overflow-hidden bg-transparent",
        className,
      )}
      data-testid="filter-results-island"
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <p className="startup-kicker text-[#5f95c8]">Matches</p>
          <p className="startup-meta truncate text-[#8ecbff]">
            {companies.length.toLocaleString()} /{" "}
            {totalCompanies.toLocaleString()}
          </p>
        </div>
        <Building2 aria-hidden className="size-4 shrink-0 text-slate-400" />
      </div>

      {hasResults ? (
        <div
          className="min-h-0 w-full min-w-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-color:rgba(142,203,255,0.32)_transparent] [scrollbar-width:thin]"
          data-testid="filter-results-scroll"
        >
          <div className="grid gap-1.5 px-3 py-2">
            {companies.map((company) => {
              const active = company.slug === selectedSlug;
              const signal = companySignal(company);

              return (
                <button
                  className={cn(
                    "group flex h-14 w-full items-center gap-2.5 overflow-hidden rounded-sm border px-2.5 py-2 text-left transition",
                    active
                      ? "border-[#8ecbff]/80 bg-[#8ecbff]/10 shadow-[inset_3px_0_0_#8ecbff]"
                      : "border-white/10 bg-white/[0.035] hover:border-[#5f95c8]/70 hover:bg-[#5f95c8]/10",
                  )}
                  data-testid={`filter-result-company-${company.slug}`}
                  key={company.id}
                  type="button"
                  onClick={() => onSelectCompany(company.slug)}
                >
                  <CompanyCardLogo
                    alt={`${company.name} logo`}
                    logoUrl={company.logoUrl}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p
                      className={cn(
                        "startup-section-title truncate text-[0.8rem] leading-tight",
                        active ? "text-[#8ecbff]" : "text-slate-100",
                      )}
                    >
                      {company.name}
                    </p>
                    <p className="startup-body-compact truncate text-[0.68rem] text-slate-400">
                      {signal || "Profile details pending"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid min-h-32 flex-1 place-items-center px-5 py-6 text-center">
          <div>
            <SearchX aria-hidden className="mx-auto size-5 text-[#a9bed3]" />
            <p className="startup-section-title mt-3 text-sm text-slate-200">
              No matching companies
            </p>
            <p className="startup-body-compact mt-2 text-xs text-slate-500">
              Loosen a filter to bring companies back into focus.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}

export const FilterResultsIsland = memo(FilterResultsIslandComponent);
