import {
  isActiveHiringSignal,
  isActiveRaisingSignal,
} from "../profile-incentives";
import type { StartupMapCompany } from "../types";

export type CompanySignalKind = "both" | "hiring" | "raising";

function signalAlpha(alpha: number, alphaMultiplier: number) {
  return Math.min(255, Math.max(0, Math.round(alpha * alphaMultiplier)));
}

export function companySignalKind(
  company: StartupMapCompany,
): CompanySignalKind | null {
  const hiring = isActiveHiringSignal(company);
  const raising = isActiveRaisingSignal(company);

  if (hiring && raising) {
    return "both";
  }

  if (raising) {
    return "raising";
  }

  if (hiring) {
    return "hiring";
  }

  return null;
}

export function companySignalStrokeHex(company: StartupMapCompany) {
  const signal = companySignalKind(company);

  if (signal === "both") {
    return "#44d6ff";
  }

  if (signal === "raising") {
    return "#ffb31a";
  }

  if (signal === "hiring") {
    return "#00d884";
  }

  return null;
}

export function companySignalStrokeColor(
  company: StartupMapCompany,
  mapMode: "dark" | "light",
  alphaMultiplier = 1,
): [number, number, number, number] | null {
  const signal = companySignalKind(company);

  if (signal === "both") {
    return [68, 214, 255, signalAlpha(248, alphaMultiplier)];
  }

  if (signal === "raising") {
    return [255, 179, 26, signalAlpha(250, alphaMultiplier)];
  }

  if (signal === "hiring") {
    return [0, 216, 132, signalAlpha(246, alphaMultiplier)];
  }

  if (mapMode === "light") {
    return null;
  }

  return null;
}

export function companySignalStrokeWidthBoost(company: StartupMapCompany) {
  return companySignalKind(company) ? 2.55 : 1;
}

export function companySignalHaloColor(
  company: StartupMapCompany,
  mapMode: "dark" | "light",
  alphaMultiplier = 1,
): [number, number, number, number] | null {
  const signal = companySignalKind(company);
  const baseAlpha = mapMode === "light" ? 86 : 68;

  if (signal === "both") {
    return [68, 214, 255, signalAlpha(baseAlpha, alphaMultiplier)];
  }

  if (signal === "raising") {
    return [255, 179, 26, signalAlpha(baseAlpha + 12, alphaMultiplier)];
  }

  if (signal === "hiring") {
    return [0, 216, 132, signalAlpha(baseAlpha + 4, alphaMultiplier)];
  }

  return null;
}

export function companySignalBadgeText(company: StartupMapCompany) {
  const signal = companySignalKind(company);

  if (signal === "both") {
    return "HIRE + RAISE";
  }

  if (signal === "raising") {
    return "RAISE";
  }

  if (signal === "hiring") {
    return "HIRING";
  }

  return "";
}

export function companySignalBadgeBackgroundColor(
  company: StartupMapCompany,
  mapMode: "dark" | "light",
  alphaMultiplier = 1,
): [number, number, number, number] {
  const signal = companySignalKind(company);
  const alpha = signalAlpha(mapMode === "light" ? 248 : 238, alphaMultiplier);

  if (signal === "both") {
    return [68, 214, 255, alpha];
  }

  if (signal === "raising") {
    return [255, 179, 26, alpha];
  }

  return [0, 216, 132, alpha];
}

export function companySignalBadgeBorderColor(
  company: StartupMapCompany,
  mapMode: "dark" | "light",
  alphaMultiplier = 1,
): [number, number, number, number] {
  const signal = companySignalKind(company);
  const alpha = signalAlpha(235, alphaMultiplier);

  if (mapMode === "dark") {
    return [245, 250, 255, alpha];
  }

  if (signal === "raising") {
    return [58, 37, 2, alpha];
  }

  if (signal === "both") {
    return [1, 39, 56, alpha];
  }

  return [1, 51, 31, alpha];
}

export function companySignalBadgeTextColor(
  company: StartupMapCompany,
): [number, number, number, number] {
  const signal = companySignalKind(company);

  if (signal === "raising") {
    return [42, 26, 1, 255];
  }

  if (signal === "both") {
    return [0, 25, 36, 255];
  }

  return [0, 35, 22, 255];
}
