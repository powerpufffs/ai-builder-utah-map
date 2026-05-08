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
    q: searchParams.get("q") ?? "",
    sectors: getListParam(searchParams, "sector"),
    stages: getListParam(searchParams, "stage"),
    counties: getListParam(searchParams, "county"),
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
