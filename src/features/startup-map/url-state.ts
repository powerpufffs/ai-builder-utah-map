import {
  createSerializer,
  parseAsArrayOf,
  parseAsFloat,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  type inferParserType,
} from "nuqs";
import { startupMapHeightMetrics } from "./map-visualization";
import type { StartupMapHeightMetric } from "./map-visualization";

export const startupMapUrlParsers = {
  bearing: parseAsFloat.withDefault(-7),
  cliffCellSize: parseAsInteger.withDefault(1700),
  cliffHexRadius: parseAsFloat.withDefault(1),
  cliffMarkerScale: parseAsFloat.withDefault(1.12),
  cliffTowerCount: parseAsInteger.withDefault(9),
  cliffVerticalDamping: parseAsFloat.withDefault(0.68),
  company: parseAsString,
  county: parseAsArrayOf(parseAsString).withDefault([]),
  founded: parseAsArrayOf(parseAsString).withDefault([]),
  funding: parseAsArrayOf(parseAsString).withDefault([]),
  headcount: parseAsArrayOf(parseAsString).withDefault([]),
  heightMetric: parseAsStringEnum<StartupMapHeightMetric>([
    ...startupMapHeightMetrics,
  ]).withDefault("headcount"),
  heightScale: parseAsInteger.withDefault(2),
  lat: parseAsFloat.withDefault(40.45),
  lifecycle: parseAsArrayOf(parseAsString).withDefault([]),
  lng: parseAsFloat.withDefault(-111.86),
  pitch: parseAsFloat.withDefault(42),
  q: parseAsString.withDefault(""),
  revenue: parseAsArrayOf(parseAsString).withDefault([]),
  sector: parseAsArrayOf(parseAsString).withDefault([]),
  signal: parseAsArrayOf(parseAsString).withDefault([]),
  stage: parseAsArrayOf(parseAsString).withDefault([]),
  view: parseAsStringEnum([
    "map",
    "timeline",
    "graph",
    "profiles",
    "admin",
  ]).withDefault("map"),
  year: parseAsInteger.withDefault(2026),
  z: parseAsFloat.withDefault(8.25),
};

export type StartupMapUrlState = inferParserType<typeof startupMapUrlParsers>;

export const serializeStartupMapUrl = createSerializer(startupMapUrlParsers);
