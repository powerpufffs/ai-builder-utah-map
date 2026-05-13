import {
  createSerializer,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  type inferParserType,
} from "nuqs";

export const startupMapUrlParsers = {
  company: parseAsString,
  county: parseAsArrayOf(parseAsString).withDefault([]),
  founded: parseAsArrayOf(parseAsString).withDefault([]),
  funding: parseAsArrayOf(parseAsString).withDefault([]),
  headcount: parseAsArrayOf(parseAsString).withDefault([]),
  internal: parseAsBoolean.withDefault(false),
  lifecycle: parseAsArrayOf(parseAsString).withDefault([]),
  q: parseAsString.withDefault(""),
  revenue: parseAsArrayOf(parseAsString).withDefault([]),
  resourceContext: parseAsArrayOf(parseAsString).withDefault([]),
  resourceIntent: parseAsArrayOf(parseAsString).withDefault([]),
  resourceLocation: parseAsArrayOf(parseAsString).withDefault([]),
  resourceSector: parseAsArrayOf(parseAsString).withDefault([]),
  resourceStage: parseAsArrayOf(parseAsString).withDefault([]),
  sector: parseAsArrayOf(parseAsString).withDefault([]),
  signal: parseAsArrayOf(parseAsString).withDefault([]),
  stage: parseAsArrayOf(parseAsString).withDefault([]),
  view: parseAsStringEnum([
    "map",
    "feed",
    "timeline",
    "graph",
    "profiles",
    "admin",
  ]).withDefault("map"),
  year: parseAsInteger.withDefault(2026),
};

export type StartupMapUrlState = inferParserType<typeof startupMapUrlParsers>;

export const serializeStartupMapUrl = createSerializer(startupMapUrlParsers);
