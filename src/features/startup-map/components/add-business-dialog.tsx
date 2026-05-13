"use client";
// oxlint-disable max-lines eslint/max-lines

import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Mail,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { StartupMapCompany, StartupMapResponse } from "../types";

export type AddBusinessDialogMode =
  | "add"
  | "claim"
  | "edit"
  | "fundraising"
  | "hiring";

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

type WizardStep = "account" | "company" | "proof";

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const employeeBands = ["1-10", "11-50", "51-200", "201-500", "501-1K", "1K+"];

const currentCalendarYear = new Date().getFullYear();
const successVisibleMs = 1400;
const dismissFadeMs = 420;

const wizardSteps: Array<{
  description: string;
  id: WizardStep;
  label: string;
  title: string;
}> = [
  {
    description: "Confirm the submitting account before any public changes.",
    id: "account",
    label: "Account",
    title: "Verify account",
  },
  {
    description: "Add the profile fields founders and investors need.",
    id: "company",
    label: "Profile",
    title: "Company details",
  },
  {
    description: "Attach a source and publish with a visible audit trail.",
    id: "proof",
    label: "Source",
    title: "Review and publish",
  },
];

const companyStepFields = [
  "companyName",
  "websiteUrl",
  "linkedinUrl",
  "sectorSlugs",
  "stageSlug",
  "city",
  "county",
  "yearFounded",
  "employeeBand",
  "hiringStatus",
  "hiringPageUrl",
  "fundraisingStatus",
  "fundraisingDesiredRound",
  "fundraisingUrl",
  "description",
];

const proofStepFields = [
  "submittedByName",
  "submitterRelationship",
  "verificationMethod",
  "authorizedToSubmit",
];

const inputClassName =
  "mt-2 h-12 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]";

const selectClassName =
  "mt-2 h-12 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]";

const textareaClassName =
  "mt-2 min-h-28 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]";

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

function isFormControl(
  value: Element | RadioNodeList | null,
): value is FormControl {
  return (
    value instanceof HTMLInputElement ||
    value instanceof HTMLSelectElement ||
    value instanceof HTMLTextAreaElement
  );
}

function getFormControl(form: HTMLFormElement, name: string) {
  const element = form.elements.namedItem(name);
  return isFormControl(element) ? element : null;
}

function reportInvalidField(field: FormControl) {
  field.focus({ preventScroll: false });
  field.reportValidity();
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
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [furthestStepIndex, setFurthestStepIndex] = useState(0);
  const [isDismissing, setIsDismissing] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const dismissTimersRef = useRef<number[]>([]);
  const catalogReady = facets.sectors.length > 0;
  const isSignalMode = mode === "hiring" || mode === "fundraising";
  const isClaimingExistingProfile = mode === "claim" && Boolean(initialCompany);
  const isEditingExistingProfile =
    (mode === "edit" || isSignalMode) && Boolean(initialCompany);
  const locksIdentityFields = mode === "claim" && Boolean(initialCompany);
  const submissionIntent =
    mode === "add" || mode === "claim" ? mode : ("edit" as const);
  const activeStep = wizardSteps[activeStepIndex] ?? wizardSteps[0]!;
  const isFinalStep = activeStepIndex === wizardSteps.length - 1;

  const clearDismissTimers = useCallback(function clearDismissTimers() {
    for (const timer of dismissTimersRef.current) {
      window.clearTimeout(timer);
    }
    dismissTimersRef.current = [];
  }, []);

  const dismissWithFade = useCallback(
    function dismissWithFade() {
      clearDismissTimers();
      setIsDismissing(true);
      const closeTimer = window.setTimeout(onClose, dismissFadeMs);
      dismissTimersRef.current = [closeTimer];
    },
    [clearDismissTimers, onClose],
  );

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissWithFade();
      }
    }

    window.addEventListener("keydown", handleEscapeKey);

    return () => {
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, [dismissWithFade, open]);

  if (!open) {
    return null;
  }

  function scheduleSuccessDismiss() {
    clearDismissTimers();
    const fadeTimer = window.setTimeout(() => {
      setIsDismissing(true);
    }, successVisibleMs);
    const closeTimer = window.setTimeout(
      onClose,
      successVisibleMs + dismissFadeMs,
    );
    dismissTimersRef.current = [fadeTimer, closeTimer];
  }

  function validateVisibleFields(form: HTMLFormElement, fieldNames: string[]) {
    for (const name of fieldNames) {
      const field = getFormControl(form, name);

      if (field && !field.checkValidity()) {
        reportInvalidField(field);
        return false;
      }
    }

    return true;
  }

  function validateStep(form: HTMLFormElement, step: WizardStep) {
    setStepError(null);

    if (step === "account") {
      const emailField = getFormControl(form, "submittedByEmail");

      if (emailField && !emailField.checkValidity()) {
        reportInvalidField(emailField);
        return false;
      }

      if (!verifiedEmail) {
        setStepError(
          "Verify your account with the magic link before continuing.",
        );
        return false;
      }

      return true;
    }

    if (step === "company") {
      if (!catalogReady) {
        setStepError(
          "Map sector options are still loading. Try again once the map is ready.",
        );
        return false;
      }

      if (!validateVisibleFields(form, companyStepFields)) {
        return false;
      }

      const hiringStatus = getFormControl(form, "hiringStatus");
      const hiringPageUrl = getFormControl(form, "hiringPageUrl");
      const fundraisingStatus = getFormControl(form, "fundraisingStatus");
      const fundraisingDesiredRound = getFormControl(
        form,
        "fundraisingDesiredRound",
      );

      if (
        hiringStatus?.value === "hiring" &&
        hiringPageUrl &&
        hiringPageUrl.value.trim().length === 0
      ) {
        setStepError("Hiring signals need a jobs or careers URL.");
        reportInvalidField(hiringPageUrl);
        return false;
      }

      if (
        fundraisingStatus?.value === "raising" &&
        fundraisingDesiredRound &&
        fundraisingDesiredRound.value.trim().length === 0
      ) {
        setStepError("Raising signals need a desired round.");
        reportInvalidField(fundraisingDesiredRound);
        return false;
      }

      return true;
    }

    return validateVisibleFields(form, proofStepFields);
  }

  function goToStep(index: number) {
    setActiveStepIndex(index);
    setFurthestStepIndex((current) => Math.max(current, index));
    setStepError(null);
  }

  function handleNext(form: HTMLFormElement | null) {
    if (!form || isFinalStep) {
      return;
    }

    if (!validateStep(form, activeStep.id)) {
      return;
    }

    goToStep(activeStepIndex + 1);
  }

  function handleStepSelect(index: number) {
    const canSelectStep =
      index <= furthestStepIndex || (Boolean(verifiedEmail) && index === 1);

    if (!canSelectStep) {
      return;
    }

    goToStep(index);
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

    setStepError(null);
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
    if (!isFinalStep) {
      handleNext(event.currentTarget);
      return;
    }

    if (!validateStep(event.currentTarget, "proof")) {
      return;
    }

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
      fundraisingDesiredRound: stringValue(formData, "fundraisingDesiredRound"),
      fundraisingStatus: stringValue(formData, "fundraisingStatus"),
      fundraisingUrl: stringValue(formData, "fundraisingUrl"),
      hiringPageUrl: stringValue(formData, "hiringPageUrl"),
      hiringStatus: stringValue(formData, "hiringStatus"),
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
      submissionIntent: stringValue(formData, "submissionIntent") || "edit",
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
    setStepError(null);
    setSubmissionState({ id: submissionId, status: "success" });
    void queryClient.invalidateQueries({ queryKey: ["startup-map"] });
    scheduleSuccessDismiss();
  }

  const isSubmitting = submissionState.status === "submitting";
  const isPublished = submissionState.status === "success";
  const canSubmit =
    !isSubmitting && !isPublished && catalogReady && Boolean(verifiedEmail);
  const title =
    mode === "hiring"
      ? "Update hiring signal"
      : mode === "fundraising"
        ? "Update raising signal"
        : isEditingExistingProfile
          ? "Edit company info"
          : isClaimingExistingProfile
            ? "Claim or update this profile"
            : "Add your business to the map";
  const publishLabel =
    mode === "hiring"
      ? "Publish hiring"
      : mode === "fundraising"
        ? "Publish raising"
        : isEditingExistingProfile
          ? "Publish edit"
          : isClaimingExistingProfile
            ? "Claim profile"
            : "Publish";
  const intentDescription = isEditingExistingProfile
    ? "Verified-email edits update the public profile immediately. Admins can still correct ownership or content."
    : isClaimingExistingProfile
      ? "Verified emails can claim up to two business profiles. Admins can reassign ownership at any time."
      : "Verified-email additions publish immediately and count as one claimed profile for that email.";

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 bg-[#02060b]/88 backdrop-blur-sm transition-opacity duration-500 md:grid md:place-items-center md:p-4",
        isDismissing ? "pointer-events-none opacity-0" : "opacity-100",
      )}
    >
      <div
        className={cn(
          "relative flex h-dvh w-full flex-col overflow-hidden bg-[#050b12] shadow-2xl shadow-black/60 transition duration-500 md:h-auto md:max-h-[92vh] md:max-w-5xl md:border md:border-white/15",
          isDismissing ? "scale-[0.985]" : "scale-100",
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative flex items-start justify-between gap-4 border-b border-white/10 px-4 py-4 md:px-6 md:py-5">
          <div className="flex min-w-0 items-start gap-3 md:gap-4">
            <div className="grid size-10 shrink-0 place-items-center border border-[#5f95c8]/50 bg-[#5f95c8]/10 text-[#5f95c8] md:size-11">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="startup-kicker text-[#5f95c8]">
                Verified self-service
              </p>
              <h2 className="startup-profile-title-compact mt-2 text-white">
                {title}
              </h2>
              <p className="startup-body-compact mt-2 max-w-2xl text-slate-400">
                {activeStep.title}: {activeStep.description}
              </p>
            </div>
          </div>
          <button
            aria-label="Close add business wizard"
            className="grid size-10 shrink-0 place-items-center border border-white/10 text-slate-400 transition hover:border-white/20 hover:text-white"
            type="button"
            onClick={dismissWithFade}
          >
            <X className="size-4" />
          </button>
        </div>

        <form
          noValidate
          key={initialCompany?.id ?? "new-business"}
          className="relative flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit}
        >
          <div className="relative grid min-h-0 flex-1 md:grid-cols-[16rem_minmax(0,1fr)]">
            <nav
              aria-label="Add business progress"
              className="border-b border-white/10 bg-[#07131f]/80 px-4 py-3 md:border-b-0 md:border-r md:px-5 md:py-6"
            >
              <div className="grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3">
                {wizardSteps.map((step, index) => {
                  const isActive = step.id === activeStep.id;
                  const isComplete =
                    (step.id === "account" && Boolean(verifiedEmail)) ||
                    (step.id === "proof" && isPublished) ||
                    (step.id !== "account" && index < activeStepIndex);
                  const canSelect =
                    index <= furthestStepIndex ||
                    (Boolean(verifiedEmail) && index === 1);

                  return (
                    <button
                      aria-current={isActive ? "step" : undefined}
                      className={cn(
                        "min-h-16 border px-3 py-2 text-left transition disabled:cursor-not-allowed md:min-h-20",
                        isActive
                          ? "border-[#8ecbff]/70 bg-[#8ecbff]/10 text-white"
                          : "border-white/10 bg-white/[0.025] text-slate-500",
                        canSelect && !isActive
                          ? "hover:border-[#5f95c8]/60 hover:text-slate-200"
                          : "",
                        !canSelect ? "opacity-55" : "",
                      )}
                      disabled={!canSelect}
                      key={step.id}
                      type="button"
                      onClick={() => handleStepSelect(index)}
                    >
                      <span
                        className={cn(
                          "startup-kicker flex items-center justify-between gap-2",
                          isComplete
                            ? "text-[#8bd17c]"
                            : isActive
                              ? "text-[#8ecbff]"
                              : "text-slate-600",
                        )}
                      >
                        <span>0{index + 1}</span>
                        {isComplete ? (
                          <CheckCircle2
                            aria-label={`${step.label} complete`}
                            className="size-4"
                          />
                        ) : null}
                      </span>
                      <span className="startup-action-label mt-2 block text-slate-200">
                        {step.label}
                      </span>
                      <span className="startup-body-compact mt-1 hidden text-slate-500 md:block">
                        {step.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="startup-body-compact mt-4 hidden border border-white/10 bg-[#050b12]/60 px-3 py-3 text-slate-400 md:block">
                {verifiedEmail ? (
                  <span className="text-[#8bd17c]">
                    Signed in as {verifiedEmail}.
                  </span>
                ) : (
                  "Magic-link verification is required before publishing."
                )}
              </div>
            </nav>

            <div className="min-h-0 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
              {!catalogReady ? (
                <div className="startup-meta mb-5 border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-amber-100">
                  Map sector options have not loaded yet. Wait until the map
                  finishes loading, then try again.
                </div>
              ) : null}

              {stepError ? (
                <div className="startup-meta mb-5 border border-[#d6687a]/40 bg-[#d6687a]/10 px-4 py-3 text-[#f4a7b4]">
                  {stepError}
                </div>
              ) : null}

              <section hidden={activeStep.id !== "account"}>
                <div className="max-w-3xl">
                  <p className="startup-kicker text-[#5f95c8]">
                    Step 01 / Account
                  </p>
                  <h3 className="mt-3 font-heading text-2xl font-semibold text-white">
                    Verify before editing the public map
                  </h3>
                  <p className="startup-body mt-3 text-slate-300">
                    Use a work email so the map can show a clear claim or update
                    trail. Signed-in users can skip this step.
                  </p>

                  <label className="mt-6 block">
                    <span className="startup-label text-slate-500">
                      Work email *
                    </span>
                    <input
                      autoComplete="email"
                      className={inputClassName}
                      name="submittedByEmail"
                      placeholder="ada@example.com"
                      readOnly={Boolean(verifiedEmail)}
                      required
                      type="email"
                      value={verifiedEmail || emailValue}
                      onChange={(event) => {
                        setEmailValue(event.target.value);
                        setSignInState({ status: "idle" });
                        setStepError(null);
                      }}
                    />
                  </label>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <button
                      className="startup-action-label inline-flex h-12 items-center justify-center gap-2 border border-[#8ecbff]/60 px-3 text-[#8ecbff] transition hover:bg-[#8ecbff]/10 disabled:opacity-60"
                      disabled={
                        Boolean(verifiedEmail) ||
                        signInState.status === "sending"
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
                    {verifiedEmail ? (
                      <button
                        className="startup-action-label inline-flex h-12 items-center justify-center gap-2 bg-[#8ecbff] px-3 text-[#050b12] transition hover:bg-[#b9e1ff]"
                        type="button"
                        onClick={() => goToStep(1)}
                      >
                        Skip to profile
                        <ArrowRight className="size-4" />
                      </button>
                    ) : null}
                  </div>

                  {signInState.status === "sent" ? (
                    <div className="startup-body-compact mt-4 border border-[#8ecbff]/40 bg-[#8ecbff]/10 px-3 py-2 text-[#8ecbff]">
                      Sign-in link sent to {signInState.email}. In local
                      development, the link is also printed in the Next.js
                      server logs.
                    </div>
                  ) : null}
                  {signInState.status === "error" ? (
                    <div className="startup-body-compact mt-4 border border-[#d6687a]/40 bg-[#d6687a]/10 px-3 py-2 text-[#d6687a]">
                      {signInState.message}
                    </div>
                  ) : null}
                </div>
              </section>

              <section hidden={activeStep.id !== "company"}>
                <div className="grid gap-5 md:grid-cols-2">
                  <label className="md:col-span-2">
                    <span className="startup-label text-slate-500">
                      Company name *
                    </span>
                    <input
                      className={cn(
                        inputClassName,
                        locksIdentityFields
                          ? "cursor-not-allowed bg-white/[0.025] text-slate-500 focus:border-white/10"
                          : "",
                      )}
                      maxLength={160}
                      name="companyName"
                      placeholder="Example Robotics"
                      readOnly={locksIdentityFields}
                      required
                      defaultValue={initialCompany?.name ?? ""}
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      Legal name
                    </span>
                    <input
                      className={cn(
                        inputClassName,
                        locksIdentityFields
                          ? "cursor-not-allowed bg-white/[0.025] text-slate-500 focus:border-white/10"
                          : "",
                      )}
                      maxLength={180}
                      name="legalName"
                      placeholder="Example Robotics, Inc."
                      readOnly={locksIdentityFields}
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      Website *
                    </span>
                    <input
                      className={inputClassName}
                      name="websiteUrl"
                      placeholder="example.com or https://example.com"
                      required
                      type="text"
                      value={websiteValue}
                      onChange={(event) => setWebsiteValue(event.target.value)}
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      LinkedIn *
                    </span>
                    <input
                      className={inputClassName}
                      name="linkedinUrl"
                      placeholder="linkedin.com/company/example"
                      required
                      type="text"
                      defaultValue={initialCompany?.linkedinUrl ?? ""}
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      Sector *
                    </span>
                    <select
                      className={selectClassName}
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
                    <span className="startup-label text-slate-500">
                      Stage *
                    </span>
                    <select
                      className={selectClassName}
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
                      className={inputClassName}
                      name="city"
                      placeholder="Salt Lake City"
                      required
                      defaultValue={initialCompany?.city ?? ""}
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      County *
                    </span>
                    <select
                      className={selectClassName}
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
                    <span className="startup-label text-slate-500">
                      Founded *
                    </span>
                    <input
                      className={inputClassName}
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
                      className={selectClassName}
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

                  <div className="border border-[#8bd17c]/30 bg-[#8bd17c]/10 p-4 md:col-span-2">
                    <p className="startup-kicker text-[#8bd17c]">
                      Hiring flair
                    </p>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <label>
                        <span className="startup-label text-slate-500">
                          Hiring status
                        </span>
                        <select
                          className={selectClassName}
                          name="hiringStatus"
                          defaultValue={
                            initialCompany?.hiringStatus ?? "unknown"
                          }
                        >
                          <option value="unknown">Unknown</option>
                          <option value="hiring">Hiring</option>
                          <option value="not_hiring">Not hiring</option>
                        </select>
                      </label>
                      <label>
                        <span className="startup-label text-slate-500">
                          Jobs or careers URL
                        </span>
                        <input
                          className={inputClassName}
                          name="hiringPageUrl"
                          placeholder="example.com/careers"
                          type="text"
                          defaultValue={initialCompany?.hiringPageUrl ?? ""}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="border border-[#f2c96d]/35 bg-[#f2c96d]/10 p-4 md:col-span-2">
                    <p className="startup-kicker text-[#f2c96d]">
                      Raising flair
                    </p>
                    <div className="mt-4 grid gap-4 md:grid-cols-3">
                      <label>
                        <span className="startup-label text-slate-500">
                          Fundraising status
                        </span>
                        <select
                          className={selectClassName}
                          name="fundraisingStatus"
                          defaultValue={
                            initialCompany?.fundraisingStatus ?? "unknown"
                          }
                        >
                          <option value="unknown">Unknown</option>
                          <option value="raising">Raising</option>
                          <option value="not_raising">Not raising</option>
                        </select>
                      </label>
                      <label>
                        <span className="startup-label text-slate-500">
                          Desired round
                        </span>
                        <input
                          className={inputClassName}
                          maxLength={80}
                          name="fundraisingDesiredRound"
                          placeholder="Seed, Series A, growth"
                          defaultValue={
                            initialCompany?.fundraisingDesiredRound ?? ""
                          }
                        />
                      </label>
                      <label>
                        <span className="startup-label text-slate-500">
                          Fundraising URL
                        </span>
                        <input
                          className={inputClassName}
                          name="fundraisingUrl"
                          placeholder="deck, memo, or contact page"
                          type="text"
                          defaultValue={initialCompany?.fundraisingUrl ?? ""}
                        />
                      </label>
                    </div>
                  </div>

                  <label className="md:col-span-2">
                    <span className="startup-label text-slate-500">
                      Description *
                    </span>
                    <textarea
                      className={textareaClassName}
                      maxLength={800}
                      name="description"
                      placeholder="What does the company build, who does it serve, and why does it belong on the Utah ecosystem map?"
                      required
                      defaultValue={initialCompany?.description ?? ""}
                    />
                  </label>
                </div>
              </section>

              <section hidden={activeStep.id !== "proof"}>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="border border-[#5f95c8]/30 bg-[#5f95c8]/10 p-4 md:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <ShieldCheck className="size-5 text-[#8ecbff]" />
                        <div>
                          <p className="startup-label text-slate-400">
                            Email verification
                          </p>
                          <p className="startup-kicker mt-1 text-[#8ecbff]">
                            {verifiedEmail
                              ? "Signed in"
                              : "Magic link required"}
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
                  </div>

                  <label>
                    <span className="startup-label text-slate-500">
                      Your name *
                    </span>
                    <input
                      className={inputClassName}
                      name="submittedByName"
                      placeholder="Ada Lovelace"
                      required
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      Your relationship *
                    </span>
                    <select
                      className={selectClassName}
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
                    <span className="startup-label text-slate-500">
                      Your title
                    </span>
                    <input
                      className={inputClassName}
                      name="submitterTitle"
                      placeholder="Founder, operator, investor"
                    />
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      Verification signal
                    </span>
                    <select
                      className={selectClassName}
                      name="verificationMethod"
                      defaultValue="verified_email"
                    >
                      <option value="verified_email">
                        Verified sign-in email
                      </option>
                      <option value="domain_email">Company-domain email</option>
                      <option value="public_evidence">Public source URL</option>
                      <option value="linkedin">LinkedIn/company profile</option>
                    </select>
                  </label>

                  <label>
                    <span className="startup-label text-slate-500">
                      Source URL
                    </span>
                    <input
                      className={inputClassName}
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
                      className="mt-2 min-h-24 w-full resize-y border border-white/10 bg-white/[0.04] px-3 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-[#5f95c8]"
                      maxLength={500}
                      name="evidenceNote"
                      placeholder={
                        isEditingExistingProfile
                          ? "Note what changed and add a public source where helpful."
                          : isClaimingExistingProfile
                            ? "Note how you are connected to this profile."
                            : "Add context for the public record."
                      }
                    />
                  </label>

                  <label className="flex items-start gap-3 border border-white/10 bg-[#050b12]/60 px-3 py-3 md:col-span-2">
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
              <input
                name="submissionIntent"
                type="hidden"
                value={submissionIntent}
              />

              {submissionState.status === "success" ? (
                <div className="startup-meta mt-5 border border-[#5f95c8]/40 bg-[#5f95c8]/10 px-4 py-3 text-[#5f95c8]">
                  Published. Activity ID {submissionState.id.slice(0, 8)}.
                </div>
              ) : null}

              {submissionState.status === "error" ? (
                <div className="startup-meta mt-5 border border-[#a9bed3]/40 bg-[#a9bed3]/10 px-4 py-3 text-[#d8e8f7]">
                  {submissionState.message}
                </div>
              ) : null}
            </div>
          </div>

          <div className="relative flex flex-col gap-3 border-t border-white/10 bg-[#050b12]/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between md:px-6 md:py-4">
            <p className="startup-body-compact max-w-2xl text-slate-400">
              {intentDescription}
            </p>
            <div className="grid grid-cols-2 gap-3 md:flex md:items-center">
              <button
                className="startup-action-label inline-flex h-12 items-center justify-center gap-2 border border-white/10 px-4 text-slate-300 transition hover:border-[#a9bed3]/60 hover:text-[#a9bed3] disabled:cursor-not-allowed disabled:opacity-45 md:w-32"
                disabled={activeStepIndex === 0 || isSubmitting}
                type="button"
                onClick={() => goToStep(Math.max(activeStepIndex - 1, 0))}
              >
                <ArrowLeft className="size-4" />
                Back
              </button>
              {isFinalStep ? (
                <button
                  aria-busy={isSubmitting}
                  className={cn(
                    "startup-action-label inline-flex h-12 items-center justify-center gap-2 bg-[#8ecbff] px-4 text-[#050b12] transition hover:bg-[#b9e1ff] disabled:opacity-70 md:min-w-44",
                    isSubmitting
                      ? "cursor-wait"
                      : "disabled:cursor-not-allowed",
                  )}
                  disabled={!canSubmit}
                  type="submit"
                >
                  <SendHorizontal className="size-4" />
                  {isSubmitting
                    ? "Submitting"
                    : isPublished
                      ? "Published"
                      : publishLabel}
                </button>
              ) : (
                <button
                  className="startup-action-label inline-flex h-12 items-center justify-center gap-2 bg-[#8ecbff] px-4 text-[#050b12] transition hover:bg-[#b9e1ff] md:min-w-44"
                  type="button"
                  onClick={(event) => handleNext(event.currentTarget.form)}
                >
                  {activeStep.id === "account" && verifiedEmail
                    ? "Skip to details"
                    : "Continue"}
                  <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          </div>
        </form>

        {submissionState.status === "success" ? (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[#050b12]/92 px-6 text-center backdrop-blur-sm">
            <div className="relative w-full max-w-md border border-[#8bd17c]/35 bg-[#07131f]/95 px-6 py-8 shadow-2xl shadow-black/50">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(139,209,124,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(139,209,124,0.06)_1px,transparent_1px)] bg-[size:24px_24px]" />
              <div className="relative">
                <div className="mx-auto grid size-20 place-items-center border border-[#8bd17c]/50 bg-[#8bd17c]/10 text-[#8bd17c] shadow-lg shadow-[#8bd17c]/10">
                  <CheckCircle2 className="size-10" />
                </div>
                <p className="startup-kicker mt-5 text-[#8bd17c]">Published</p>
                <h3 className="mt-3 font-heading text-3xl font-semibold text-white">
                  Submission received
                </h3>
                <p className="startup-body mt-3 text-slate-300">
                  Thanks. The map has the update and the activity trail is
                  recorded.
                </p>
                <div className="startup-meta mt-5 border border-[#8bd17c]/30 bg-[#8bd17c]/10 px-4 py-3 text-[#c8f0bf]">
                  Activity ID {submissionState.id.slice(0, 8)}
                </div>
                <p className="startup-action-label mt-5 inline-flex items-center justify-center gap-2 text-[#8ecbff]">
                  <Sparkles className="size-4" />
                  Closing automatically
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
