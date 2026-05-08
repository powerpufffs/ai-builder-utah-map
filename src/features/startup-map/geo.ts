const cityCoordinates = new Map<string, [number, number]>([
  ["alpine", [-111.7777, 40.4533]],
  ["american fork", [-111.7958, 40.3769]],
  ["bluffdale", [-111.9388, 40.4897]],
  ["cottonwood heights", [-111.8102, 40.6197]],
  ["draper", [-111.8638, 40.5247]],
  ["fruit heights", [-111.9022, 41.0327]],
  ["heber city", [-111.4132, 40.5069]],
  ["herriman", [-112.0327, 40.5141]],
  ["highland", [-111.8011, 40.425]],
  ["kaysville", [-111.9386, 41.0352]],
  ["layton", [-111.9711, 41.0602]],
  ["lehi", [-111.8508, 40.3916]],
  ["lindon", [-111.7208, 40.3433]],
  ["midvale", [-111.8999, 40.6111]],
  ["murray", [-111.8879, 40.6669]],
  ["ogden", [-111.9738, 41.223]],
  ["orem", [-111.6946, 40.2969]],
  ["park city", [-111.4979, 40.6461]],
  ["pleasant grove", [-111.7385, 40.3641]],
  ["provo", [-111.6585, 40.2338]],
  ["salt lake city", [-111.891, 40.7608]],
  ["sandy", [-111.8389, 40.5649]],
  ["saratoga springs", [-111.9047, 40.3491]],
  ["south jordan", [-111.9297, 40.5622]],
  ["st. george", [-113.5684, 37.0965]],
  ["west jordan", [-111.9391, 40.6097]],
  ["west valley city", [-112.0011, 40.6916]],
]);

const countyCoordinates = new Map<string, [number, number]>([
  ["davis", [-112.0497, 40.9906]],
  ["salt lake", [-111.928, 40.667]],
  ["summit", [-111.47, 40.86]],
  ["utah", [-111.73, 40.18]],
  ["wasatch", [-111.35, 40.38]],
  ["weber", [-111.97, 41.25]],
  ["washington", [-113.52, 37.2]],
]);

const UTAH_CENTER: [number, number] = [-111.86, 40.45];

function hashString(value: string) {
  let hash = 0;

  for (const character of value) {
    hash = (hash << 5) - hash + character.charCodeAt(0);
    hash |= 0;
  }

  return Math.abs(hash);
}

function jitterCoordinate(
  [longitude, latitude]: [number, number],
  seed: string,
  radius = 0.035,
) {
  const hash = hashString(seed);
  const angle = ((hash % 360) * Math.PI) / 180;
  const distance = (((hash % 100) / 100) * radius) / 2 + radius / 2;

  return {
    longitude: longitude + Math.cos(angle) * distance,
    latitude: latitude + Math.sin(angle) * distance,
  };
}

export function resolveCompanyCoordinate(input: {
  city: string | null;
  county: string | null;
  latitude: number | null;
  longitude: number | null;
  slug: string;
}) {
  if (input.latitude && input.longitude) {
    return {
      latitude: input.latitude,
      longitude: input.longitude,
      coordinatePrecision: "address" as const,
    };
  }

  const city = input.city?.toLowerCase();
  const county = input.county?.toLowerCase();

  if (city && cityCoordinates.has(city)) {
    return {
      ...jitterCoordinate(cityCoordinates.get(city)!, input.slug),
      coordinatePrecision: "city" as const,
    };
  }

  if (county && countyCoordinates.has(county)) {
    return {
      ...jitterCoordinate(countyCoordinates.get(county)!, input.slug, 0.08),
      coordinatePrecision: "county" as const,
    };
  }

  return {
    ...jitterCoordinate(UTAH_CENTER, input.slug, 0.9),
    coordinatePrecision: "state" as const,
  };
}
