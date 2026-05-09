import {
  createSerializer,
  parseAsArrayOf,
  parseAsFloat,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  type inferParserType,
} from "nuqs";

export const startupMapUrlParsers = {
  bearing: parseAsFloat.withDefault(-7),
  company: parseAsString,
  county: parseAsArrayOf(parseAsString).withDefault([]),
  founded: parseAsArrayOf(parseAsString).withDefault([]),
  funding: parseAsArrayOf(parseAsString).withDefault([]),
  headcount: parseAsArrayOf(parseAsString).withDefault([]),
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
