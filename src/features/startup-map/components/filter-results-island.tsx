"use client";

import { Building2, MapPin, SearchX } from "lucide-react";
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

function companyLocation(company: StartupMapCompany) {
  return [company.city, company.county].filter(Boolean).join(", ") || "Utah";
}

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
      <div className="flex h-full min-h-[4.5rem] w-full items-center justify-center bg-white/[0.04]">
        <Building2 aria-hidden className="size-9 text-slate-600" />
      </div>
    );
  }

  return (
    <div className="relative h-[4.5rem] w-full bg-white/[0.06]">
      <Image
        alt={alt}
        className="object-contain p-2"
        fill
        sizes="220px"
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
        "pointer-events-auto flex w-full min-w-0 flex-col overflow-hidden rounded-t-lg border border-white/15 border-b-0 bg-[#050b12]/92 shadow-[0_-12px_40px_rgb(0_0_0/28%)] backdrop-blur-xl lg:rounded-lg lg:border-b",
        className,
      )}
      data-testid="filter-results-island"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <p className="startup-kicker text-[#5f95c8]">Matching companies</p>
          <p className="startup-meta mt-0.5 truncate text-[#8ecbff]">
            {companies.length.toLocaleString()} /{" "}
            {totalCompanies.toLocaleString()}
          </p>
        </div>
        <Building2 aria-hidden className="size-4 shrink-0 text-slate-400" />
      </div>

      {hasResults ? (
        <div
          className="min-h-0 w-full min-w-0 touch-pan-x overscroll-x-contain [scrollbar-width:thin]"
          data-testid="filter-results-scroll"
        >
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 py-3 sm:px-4">
            {companies.map((company) => {
              const active = company.slug === selectedSlug;
              const signal = companySignal(company);

              return (
                <button
                  className={cn(
                    "group flex w-[13.5rem] shrink-0 snap-start flex-col overflow-hidden rounded-lg border text-left transition sm:w-[15rem]",
                    active
                      ? "border-[#8ecbff]/80 bg-[#8ecbff]/10 ring-1 ring-[#8ecbff]/35"
                      : "border-white/10 bg-white/[0.035] hover:border-[#5f95c8]/70 hover:bg-[#5f95c8]/10",
                  )}
                  data-testid={`filter-result-company-${company.slug}`}
                  key={company.id}
                  type="button"
                  onClick={() => onSelectCompany(company.slug)}
                >
                  <div className="shrink-0 overflow-hidden border-b border-white/10">
                    <CompanyCardLogo
                      alt={`${company.name} logo`}
                      logoUrl={company.logoUrl}
                    />
                  </div>
                  <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-2.5">
                    <p
                      className={cn(
                        "startup-section-title line-clamp-2 min-h-[2.5rem] text-sm leading-tight",
                        active ? "text-[#8ecbff]" : "text-slate-100",
                      )}
                    >
                      {company.name}
                    </p>
                    <p className="startup-body-compact line-clamp-2 text-xs text-slate-400">
                      {signal || "Profile details pending"}
                    </p>
                    <div className="startup-meta mt-auto flex min-w-0 items-center gap-1 text-slate-500">
                      <MapPin aria-hidden className="size-3 shrink-0" />
                      <span className="truncate text-[0.65rem]">
                        {companyLocation(company)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid min-h-[7.5rem] place-items-center px-5 py-6 text-center">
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
