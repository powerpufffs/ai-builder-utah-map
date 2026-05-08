"use client";

import {
  BriefcaseBusiness,
  Building2,
  ExternalLink,
  Link2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { StartupMapCompany } from "../types";

type ProfilePanelProps = {
  className?: string | undefined;
  company: StartupMapCompany | null;
  fallbackCompany: StartupMapCompany | null;
};

function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r border-white/10 px-4 py-3 last:border-r-0">
      <p className="font-mono text-xs text-slate-500">{label}</p>
      <p className="mt-1 truncate font-mono text-sm text-slate-100">{value}</p>
    </div>
  );
}

export function ProfilePanel({
  className,
  company,
  fallbackCompany,
}: ProfilePanelProps) {
  const selectedCompany = company ?? fallbackCompany;

  return (
    <aside
      className={cn(
        "flex min-h-0 flex-col border-l border-white/10 bg-[#071015]/95 max-lg:order-3 max-lg:border-l-0",
        className,
      )}
    >
      <div className="border-b border-white/10 px-5 py-5">
        <p className="font-mono text-xs font-semibold text-[#63d2c6]">
          PROFILE
        </p>
        {selectedCompany ? (
          <div className="mt-5">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center border border-white/15 bg-white/[0.04]">
                <Building2 className="size-5 text-[#f7c948]" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-heading text-3xl font-semibold text-white">
                  {selectedCompany.name}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" />
                    {selectedCompany.city ?? "Utah"}
                  </span>
                  <span>{selectedCompany.stage?.name ?? "Stage unknown"}</span>
                  <span className="inline-flex items-center gap-1 text-[#63d2c6]">
                    <ShieldCheck className="size-3" />
                    {selectedCompany.verificationStatus.replaceAll("_", " ")}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 border border-white/10">
              <DetailStat
                label="Employees"
                value={selectedCompany.employeeBand ?? "Unknown"}
              />
              <DetailStat
                label="Sector"
                value={selectedCompany.sectors[0]?.name ?? "Unknown"}
              />
              <DetailStat
                label="Freshness"
                value={
                  selectedCompany.lastConfirmedAt
                    ? new Intl.DateTimeFormat("en", {
                        month: "short",
                        year: "numeric",
                      }).format(new Date(selectedCompany.lastConfirmedAt))
                    : "Seed"
                }
              />
            </div>
          </div>
        ) : (
          <div className="mt-12 border border-white/10 bg-white/[0.035] p-5 text-sm text-slate-400">
            No profile selected.
          </div>
        )}
      </div>

      {selectedCompany ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 max-lg:flex-none max-lg:overflow-visible">
          <div className="space-y-6">
            <section>
              <p className="mb-3 font-heading text-sm font-semibold text-[#f7c948]">
                Overview
              </p>
              <p className="text-[15px] leading-7 text-slate-300">
                {selectedCompany.description ?? "No description available."}
              </p>
            </section>

            <section>
              <p className="mb-3 font-heading text-sm font-semibold text-slate-400">
                Evidence
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="border border-white/10 px-3 py-2 text-xs text-slate-300">
                  Seed CSV
                </span>
                <span className="border border-white/10 px-3 py-2 text-xs text-slate-300">
                  {selectedCompany.coordinatePrecision} coordinate
                </span>
                <span className="border border-white/10 px-3 py-2 text-xs text-slate-300">
                  Founder claim pending
                </span>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-2">
              {selectedCompany.websiteUrl ? (
                <a
                  className="inline-flex items-center justify-center gap-2 border border-white/15 px-3 py-3 text-xs font-semibold text-white transition hover:border-[#f7c948] hover:text-[#f7c948]"
                  href={selectedCompany.websiteUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <ExternalLink className="size-4" />
                  Website
                </a>
              ) : null}
              {selectedCompany.linkedinUrl ? (
                <a
                  className="inline-flex items-center justify-center gap-2 border border-white/15 px-3 py-3 text-xs font-semibold text-white transition hover:border-[#63d2c6] hover:text-[#63d2c6]"
                  href={selectedCompany.linkedinUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <Link2 className="size-4" />
                  LinkedIn
                </a>
              ) : null}
            </section>
          </div>
        </div>
      ) : null}

      <div className="border-t border-white/10 p-5">
        <button
          className="flex w-full items-center justify-center gap-2 bg-[#f7c948] px-4 py-3 text-sm font-semibold text-[#071015] transition hover:bg-[#ffd66e]"
          type="button"
        >
          <BriefcaseBusiness className="size-4" />
          Claim / update profile
        </button>
      </div>
    </aside>
  );
}
