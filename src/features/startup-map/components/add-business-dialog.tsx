"use client";
// oxlint-disable max-lines eslint/max-lines

import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  Mail,
  SendHorizontal,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import type { StartupMapCompany, StartupMapResponse } from "../types";

export type AddBusinessDialogMode = "add" | "claim" | "edit";

type AddBusinessDialogProps = {
  facets: StartupMapResponse["facets"];
  initialCompany?: StartupMapCompany | null;
  mode?: AddBusinessDialogMode | undefined;
  open: boolean;
  onClose: () => void;
};

type SubmissionState =
  | { status: "idle" }
  | { status: "submitting" }
  | { id: string; status: "success" }
  | { message: string; status: "error" };

type SignInState =
  | { status: "idle" }
  | { status: "sending" }
  | { email: string; status: "sent" }
  | { message: string; status: "error" };

const employeeBands = ["1-10", "11-50", "51-200", "201-500", "501-1K", "1K+"];

const currentCalendarYear = new Date().getFullYear();

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorMessage(value: unknown) {
  if (!isRecord(value) || typeof value.error !== "string") {
    return "Submission failed.";
  }

  const issues = value.issues;

  if (isRecord(issues)) {
    for (const [, messages] of Object.entries(issues)) {
      if (
        Array.isArray(messages) &&
        messages.length > 0 &&
        typeof messages[0] === "string"
      ) {
        const detail = messages[0];
        return detail.trim().length > 0
          ? `${value.error}: ${detail}`
          : value.error;
      }
    }
  }

  return value.error;
}

function getSubmissionId(value: unknown) {
  if (!isRecord(value) || !isRecord(value.submission)) {
    return null;
  }

  return typeof value.submission.id === "string" ? value.submission.id : null;
}

export function AddBusinessDialog({
  facets,
  initialCompany = null,
  mode = initialCompany ? "claim" : "add",
  onClose,
  open,
}: AddBusinessDialogProps) {
  const queryClient = useQueryClient();
  const session = authClient.useSession();
  const verifiedEmail = session.data?.user.email?.trim().toLowerCase() ?? "";
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    status: "idle",
  });
  const [signInState, setSignInState] = useState<SignInState>({
    status: "idle",
  });
  const [websiteValue, setWebsiteValue] = useState(
    initialCompany?.websiteUrl ?? "",
  );
  const [emailValue, setEmailValue] = useState("");
  const catalogReady = facets.sectors.length > 0;
  const isClaimingExistingProfile = Boolean(initialCompany);
  const isEditingExistingProfile = mode === "edit" && Boolean(initialCompany);

  if (!open) {
    return null;
  }

  async function handleSendMagicLink() {
    const targetEmail = emailValue.trim().toLowerCase();

    if (!targetEmail) {
      setSignInState({
        message: "Enter an email address before sending a sign-in link.",
        status: "error",
      });
      return;
    }

    setSignInState({ status: "sending" });

    const callbackURL = `${window.location.pathname}${window.location.search}`;
    const result = await authClient.signIn.magicLink({
      callbackURL,
      email: targetEmail,
    });

    if (result.error) {
      setSignInState({
        message: result.error.message ?? "Could not send sign-in link.",
        status: "error",
      });
      return;
    }

    setSignInState({ email: targetEmail, status: "sent" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!catalogReady) {
      setSubmissionState({
        message:
          "Sector options have not loaded yet. Close this form and try again once the map is ready.",
        status: "error",
      });
      return;
    }

    if (!verifiedEmail) {
      setSubmissionState({
        message: "Verify your email with a magic link before publishing.",
        status: "error",
      });
      return;
    }

    setSubmissionState({ status: "submitting" });

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      city: stringValue(formData, "city"),
      companyName: stringValue(formData, "companyName"),
      county: stringValue(formData, "county"),
      description: stringValue(formData, "description"),
      employeeBand: stringValue(formData, "employeeBand"),
      authorizedToSubmit: formData.get("authorizedToSubmit") === "on",
      evidenceNote: stringValue(formData, "evidenceNote"),
      evidenceUrl: stringValue(formData, "evidenceUrl"),
      existingCompanyId: initialCompany?.id ?? null,
      legalName: stringValue(formData, "legalName"),
      linkedinUrl: stringValue(formData, "linkedinUrl"),
      sectorSlugs: formData
        .getAll("sectorSlugs")
        .filter((value): value is string => typeof value === "string"),
      stageSlug: stringValue(formData, "stageSlug"),
      state: stringValue(formData, "state") || "UT",
      submittedByEmail: verifiedEmail,
      submittedByName: stringValue(formData, "submittedByName"),
      submitterRelationship: stringValue(formData, "submitterRelationship"),
      submitterTitle: stringValue(formData, "submitterTitle"),
      submissionIntent: stringValue(formData, "submissionIntent") || mode,
      verificationMethod: stringValue(formData, "verificationMethod"),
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
    setWebsiteValue("");
    setEmailValue("");
    await queryClient.invalidateQueries({ queryKey: ["startup-map"] });
    setSubmissionState({ id: submissionId, status: "success" });
  }

  const isSubmitting = submissionState.status === "submitting";
  const canSubmit = !isSubmitting && catalogReady && Boolean(verifiedEmail);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#02060b]/80 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden border border-white/15 bg-[#050b12] shadow-2xl shadow-black/60">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div className="flex items-start gap-4">
            <div className="grid size-11 shrink-0 place-items-center border border-[#5f95c8]/50 bg-[#5f95c8]/10 text-[#5f95c8]">
              <Building2 className="size-5" />
            </div>
            <div>
              <p className="startup-kicker text-[#5f95c8]">
                Verified self-service
              </p>
              <h2 className="startup-profile-title mt-2 text-white">
                {isEditingExistingProfile
                  ? "Edit company info"
                  : isClaimingExistingProfile
                    ? "Claim or update this profile"
                    : "Add your business to the map"}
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
          key={initialCompany?.id ?? "new-business"}
          className="relative min-h-0 overflow-y-auto px-6 py-6"
          onSubmit={handleSubmit}
        >
          {!catalogReady ? (
            <div className="startup-meta mb-5 border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-amber-100">
              Map sector options have not loaded yet. Close this form, wait
              until the map finishes loading, then try again.
            </div>
          ) : null}
          <div className="grid gap-5 md:grid-cols-2">
            <label className="md:col-span-2">
              <span className="startup-label text-slate-500">
                Company name *
              </span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                maxLength={160}
                name="companyName"
                placeholder="Example Robotics"
                required
                defaultValue={initialCompany?.name ?? ""}
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">Website *</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                name="websiteUrl"
                placeholder="example.com or https://example.com"
                required
                type="text"
                value={websiteValue}
                onChange={(event) => setWebsiteValue(event.target.value)}
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">LinkedIn *</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                name="linkedinUrl"
                placeholder="linkedin.com/company/example"
                required
                type="text"
                defaultValue={initialCompany?.linkedinUrl ?? ""}
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">Sector *</span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                name="sectorSlugs"
                required={facets.sectors.length > 0}
                defaultValue={initialCompany?.sectors[0]?.slug ?? ""}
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
              <span className="startup-label text-slate-500">Stage *</span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                name="stageSlug"
                required={facets.stages.length > 0}
                defaultValue={initialCompany?.stage?.slug ?? ""}
              >
                <option value="">Select stage</option>
                {facets.stages.map((stage) => (
                  <option key={stage.slug} value={stage.slug}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="startup-label text-slate-500">City *</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                name="city"
                placeholder="Salt Lake City"
                required
                defaultValue={initialCompany?.city ?? ""}
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">County *</span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                name="county"
                required={facets.counties.length > 0}
                defaultValue={initialCompany?.county ?? ""}
              >
                <option value="">Select county</option>
                {facets.counties.map((county) => (
                  <option key={county.slug} value={county.label}>
                    {county.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="startup-label text-slate-500">Founded *</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                max={currentCalendarYear}
                min="1800"
                name="yearFounded"
                placeholder="2022"
                required
                type="number"
                defaultValue={initialCompany?.yearFounded ?? ""}
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">
                Employee band *
              </span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                name="employeeBand"
                required
                defaultValue={initialCompany?.employeeBand ?? ""}
              >
                <option value="">Select employee band</option>
                {employeeBands.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-2">
              <span className="startup-label text-slate-500">
                Description *
              </span>
              <textarea
                className="mt-2 min-h-28 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                maxLength={800}
                name="description"
                placeholder="What does the company build, who does it serve, and why does it belong on the Utah ecosystem map?"
                required
                defaultValue={initialCompany?.description ?? ""}
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">Your name *</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                name="submittedByName"
                placeholder="Ada Lovelace"
                required
              />
            </label>

            <label>
              <span className="startup-label text-slate-500">Work email *</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                name="submittedByEmail"
                placeholder="ada@example.com"
                readOnly={Boolean(verifiedEmail)}
                required
                type="email"
                value={verifiedEmail || emailValue}
                onChange={(event) => {
                  setEmailValue(event.target.value);
                  setSignInState({ status: "idle" });
                }}
              />
              <button
                className="startup-action-label mt-2 inline-flex h-9 w-full items-center justify-center gap-2 border border-[#8ecbff]/60 px-3 text-[#8ecbff] transition hover:bg-[#8ecbff]/10 disabled:opacity-60"
                disabled={
                  Boolean(verifiedEmail) || signInState.status === "sending"
                }
                type="button"
                onClick={() => void handleSendMagicLink()}
              >
                <Mail className="size-4" />
                {verifiedEmail
                  ? "Email verified"
                  : signInState.status === "sending"
                    ? "Sending"
                    : "Send sign-in link"}
              </button>
            </label>

            <label>
              <span className="startup-label text-slate-500">
                Your relationship *
              </span>
              <select
                className="mt-2 h-11 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                name="submitterRelationship"
                required
              >
                <option value="founder">Founder</option>
                <option value="owner">Owner</option>
                <option value="executive">Executive</option>
                <option value="employee">Employee</option>
                <option value="investor">Investor</option>
                <option value="advisor">Advisor</option>
              </select>
            </label>

            <label>
              <span className="startup-label text-slate-500">Your title</span>
              <input
                className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                name="submitterTitle"
                placeholder="Founder, operator, investor"
              />
            </label>

            <section className="md:col-span-2 border border-[#5f95c8]/30 bg-[#5f95c8]/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="size-5 text-[#8ecbff]" />
                  <div>
                    <p className="startup-label text-slate-400">
                      Email verification
                    </p>
                    <p className="startup-kicker mt-1 text-[#8ecbff]">
                      {verifiedEmail ? "SIGNED IN" : "MAGIC LINK REQUIRED"}
                    </p>
                  </div>
                </div>
                {verifiedEmail ? (
                  <span className="startup-kicker inline-flex items-center gap-2 border border-[#8bd17c]/40 bg-[#8bd17c]/10 px-3 py-1.5 text-[#8bd17c]">
                    <CheckCircle2 className="size-4" />
                    {verifiedEmail}
                  </span>
                ) : null}
              </div>
              {signInState.status === "sent" ? (
                <div className="startup-body-compact mt-4 border border-[#8ecbff]/40 bg-[#8ecbff]/10 px-3 py-2 text-[#8ecbff]">
                  Sign-in link sent to {signInState.email}. In local
                  development, the link is also printed in the Next.js server
                  logs.
                </div>
              ) : null}
              {signInState.status === "error" ? (
                <div className="startup-body-compact mt-4 border border-[#d6687a]/40 bg-[#d6687a]/10 px-3 py-2 text-[#d6687a]">
                  {signInState.message}
                </div>
              ) : null}

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label>
                  <span className="startup-label text-slate-500">
                    Verification signal
                  </span>
                  <select
                    className="mt-2 h-11 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
                    name="verificationMethod"
                    defaultValue="verified_email"
                  >
                    <option value="verified_email">
                      Verified sign-in email
                    </option>
                    <option value="domain_email">Company-domain email</option>
                    <option value="public_evidence">Public evidence URL</option>
                    <option value="linkedin">LinkedIn/company profile</option>
                  </select>
                </label>

                <label>
                  <span className="startup-label text-slate-500">
                    Evidence URL
                  </span>
                  <input
                    className="mt-2 h-11 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                    name="evidenceUrl"
                    placeholder="Press, website, state filing, funding news"
                    type="text"
                  />
                </label>

                <label className="md:col-span-2">
                  <span className="startup-label text-slate-500">
                    Verification note
                  </span>
                  <textarea
                    className="mt-2 min-h-20 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                    maxLength={500}
                    name="evidenceNote"
                    placeholder={
                      isEditingExistingProfile
                        ? "Note what changed and add public evidence where helpful."
                        : isClaimingExistingProfile
                          ? "Note how you are connected to this profile."
                          : "Add context for the public record."
                    }
                  />
                </label>

                <label className="md:col-span-2 flex items-start gap-3 border border-white/10 bg-[#050b12]/60 px-3 py-3">
                  <input
                    className="mt-1 size-4 accent-[#8ecbff]"
                    name="authorizedToSubmit"
                    required
                    type="checkbox"
                  />
                  <span className="startup-body-compact text-slate-300">
                    I am authorized to publish this business profile.
                  </span>
                </label>
              </div>
            </section>

            <input
              name="existingCompanyId"
              type="hidden"
              value={initialCompany?.id ?? ""}
            />
            <input name="state" type="hidden" value="UT" />
            <input name="submissionIntent" type="hidden" value={mode} />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <p className="startup-body max-w-xl text-slate-400">
              {isEditingExistingProfile
                ? "Verified-email edits update the public profile immediately. Admins can still correct ownership or content."
                : isClaimingExistingProfile
                  ? "Verified emails can claim up to two business profiles. Admins can reassign ownership at any time."
                  : "Verified-email additions publish immediately and count as one claimed profile for that email."}
            </p>
            <button
              className="startup-action-label inline-flex h-11 min-w-44 items-center justify-center gap-2 bg-[#8ecbff] px-5 text-[#050b12] transition hover:bg-[#b9e1ff] disabled:cursor-wait disabled:opacity-70"
              disabled={!canSubmit}
              type="submit"
            >
              <SendHorizontal className="size-4" />
              {isSubmitting
                ? "Submitting"
                : isEditingExistingProfile
                  ? "Publish edit"
                  : isClaimingExistingProfile
                    ? "Claim profile"
                    : "Publish"}
            </button>
          </div>

          {submissionState.status === "success" ? (
            <div className="startup-meta mt-4 border border-[#5f95c8]/40 bg-[#5f95c8]/10 px-4 py-3 text-[#5f95c8]">
              Published. Activity ID {submissionState.id.slice(0, 8)}.
            </div>
          ) : null}

          {submissionState.status === "error" ? (
            <div className="startup-meta mt-4 border border-[#a9bed3]/40 bg-[#a9bed3]/10 px-4 py-3 text-[#d8e8f7]">
              {submissionState.message}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
