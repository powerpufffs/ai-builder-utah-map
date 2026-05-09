import { NextResponse } from "next/server";
import { getStartupMapData } from "@/features/startup-map/server/map-data";

export const dynamic = "force-dynamic";

function getListParam(searchParams: URLSearchParams, key: string) {
  return searchParams
    .getAll(key)
    .flatMap((value) => value.split(","))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const data = await getStartupMapData({
    counties: getListParam(searchParams, "county"),
    founded: getListParam(searchParams, "founded"),
    funding: getListParam(searchParams, "funding"),
    headcounts: getListParam(searchParams, "headcount"),
    lifecycles: getListParam(searchParams, "lifecycle"),
    q: searchParams.get("q") ?? "",
    revenue: getListParam(searchParams, "revenue"),
    sectors: getListParam(searchParams, "sector"),
    signals: getListParam(searchParams, "signal"),
    stages: getListParam(searchParams, "stage"),
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
