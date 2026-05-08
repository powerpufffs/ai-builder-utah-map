"use client";

import { Building2, SendHorizontal, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { StartupMapResponse } from "../types";

type AddBusinessDialogProps = {
  facets: StartupMapResponse["facets"];
  open: boolean;
  onClose: () => void;
};

type SubmissionState =
  | { status: "idle" }
  | { status: "submitting" }
  | { id: string; status: "success" }
  | { message: string; status: "error" };

const employeeBands = ["1-10", "11-50", "51-200", "201-500", "501-1K", "1K+"];

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorMessage(value: unknown) {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : "Submission failed.";
}

function getSubmissionId(value: unknown) {
  if (!isRecord(value) || !isRecord(value.submission)) {
    return null;
  }

  return typeof value.submission.id === "string" ? value.submission.id : null;
}

export function AddBusinessDialog({
  facets,
  onClose,
  open,
}: AddBusinessDialogProps) {
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    status: "idle",
  });

  if (!open) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmissionState({ status: "submitting" });

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      city: stringValue(formData, "city"),
      companyName: stringValue(formData, "companyName"),
      county: stringValue(formData, "county"),
      description: stringValue(formData, "description"),
      employeeBand: stringValue(formData, "employeeBand"),
      evidenceNote: stringValue(formData, "evidenceNote"),
      evidenceUrl: stringValue(formData, "evidenceUrl"),
      legalName: stringValue(formData, "legalName"),
      linkedinUrl: stringValue(formData, "linkedinUrl"),
      sectorSlugs: formData
        .getAll("sectorSlugs")
        .filter((value): value is string => typeof value === "string"),
      stageSlug: stringValue(formData, "stageSlug"),
      state: stringValue(formData, "state") || "UT",
      submittedByEmail: stringValue(formData, "submittedByEmail"),
      submittedByName: stringValue(formData, "submittedByName"),
      submitterTitle: stringValue(formData, "submitterTitle"),
      websiteUrl: stringValue(formData, "websiteUrl"),
      yearFounded: stringValue(formData, "yearFounded"),
    };

    const response = await fetch("/api/self-service/company-submissions", {
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    if (!response.ok) {
      const result: unknown = await response.json().catch(() => null);
      setSubmissionState({
        message: getErrorMessage(result),
        status: "error",
      });
      return;
    }

    const result: unknown = await response.json();
    const submissionId = getSubmissionId(result);

    if (!submissionId) {
      setSubmissionState({
        message: "Submission succeeded, but the response was unreadable.",
        status: "error",
      });
      return;
    }

    form.reset();
    setSubmissionState({ id: submissionId, status: "success" });
  }

  const isSubmitting = submissionState.status === "submitting";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#02070a]/80 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden border border-white/15 bg-[#071015] shadow-2xl shadow-black/60">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div className="flex items-start gap-4">
            <div className="grid size-11 shrink-0 place-items-center border border-[#63d2c6]/50 bg-[#63d2c6]/10 text-[#63d2c6]">
              <Building2 className="size-5" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold uppercase text-[#63d2c6]">
                Self-service intake
              </p>
              <h2 className="mt-2 font-heading text-2xl font-semibold uppercase tracking-normal text-white">
                Add a missing business
              </h2>
            </div>
          </div>
          <button
            aria-label="Close add business dialog"
            className="grid size-9 place-items-center border border-white/10 text-slate-400 transition hover:border-white/20 hover:text-white"
            type="button"
            onClick={onClose}
          >
            <X className="size-4" />
          </button>
        </div>

        <form
          className="relative min-h-0 overflow-y-auto px-6 py-6"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-5 md:grid-cols-2">
            <label className="md:col-span-2">
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Company name *
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                maxLength={160}
                name="companyName"
                placeholder="Example Robotics"
                required
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Website *
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="websiteUrl"
                placeholder="https://example.com"
                required
                type="url"
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                LinkedIn
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="linkedinUrl"
                placeholder="https://linkedin.com/company/example"
                type="url"
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Sector *
              </span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#0b151b] px-3 text-sm text-white outline-none transition focus:border-[#63d2c6]"
                name="sectorSlugs"
                required
              >
                <option value="">Select sector</option>
                {facets.sectors.map((sector) => (
                  <option key={sector.slug} value={sector.slug}>
                    {sector.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Stage
              </span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#0b151b] px-3 text-sm text-white outline-none transition focus:border-[#63d2c6]"
                name="stageSlug"
              >
                <option value="">Unknown</option>
                {facets.stages.map((stage) => (
                  <option key={stage.slug} value={stage.slug}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                City *
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="city"
                placeholder="Salt Lake City"
                required
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                County
              </span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#0b151b] px-3 text-sm text-white outline-none transition focus:border-[#63d2c6]"
                name="county"
              >
                <option value="">Unknown</option>
                {facets.counties.map((county) => (
                  <option key={county.slug} value={county.label}>
                    {county.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Founded
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                max="2026"
                min="1800"
                name="yearFounded"
                placeholder="2022"
                type="number"
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Employee band
              </span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#0b151b] px-3 text-sm text-white outline-none transition focus:border-[#63d2c6]"
                name="employeeBand"
              >
                <option value="">Unknown</option>
                {employeeBands.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-2">
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Description *
              </span>
              <textarea
                className="mt-2 min-h-28 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                maxLength={800}
                name="description"
                placeholder="What does the company build, who does it serve, and why does it belong on the Utah ecosystem map?"
                required
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Your name *
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="submittedByName"
                placeholder="Ada Lovelace"
                required
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Work email *
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="submittedByEmail"
                placeholder="ada@example.com"
                required
                type="email"
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Your title
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="submitterTitle"
                placeholder="Founder, operator, investor"
              />
            </label>

            <label>
              <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Evidence URL
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#63d2c6]"
                name="evidenceUrl"
                placeholder="Press, website, state filing, funding news"
                type="url"
              />
            </label>

            <input name="state" type="hidden" value="UT" />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <p className="max-w-xl text-sm leading-6 text-slate-400">
              Submissions enter a review queue before they appear on the public
              map. Domain email and evidence URLs make approval faster.
            </p>
            <button
              className="inline-flex h-12 min-w-44 items-center justify-center gap-2 bg-[#f7c948] px-5 font-mono text-sm font-semibold uppercase text-[#071015] transition hover:bg-[#ffd66e] disabled:cursor-wait disabled:opacity-70"
              disabled={isSubmitting}
              type="submit"
            >
              <SendHorizontal className="size-4" />
              {isSubmitting ? "Submitting" : "Submit"}
            </button>
          </div>

          {submissionState.status === "success" ? (
            <div className="mt-4 border border-[#63d2c6]/40 bg-[#63d2c6]/10 px-4 py-3 font-mono text-xs text-[#63d2c6]">
              Submission received. Review ID {submissionState.id.slice(0, 8)}.
            </div>
          ) : null}

          {submissionState.status === "error" ? (
            <div className="mt-4 border border-[#ff8a4c]/40 bg-[#ff8a4c]/10 px-4 py-3 font-mono text-xs text-[#ffb08a]">
              {submissionState.message}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
