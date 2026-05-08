import { NextResponse } from "next/server";
import { listCompanySubmissions } from "@/features/startup-map/server/self-service";

export const dynamic = "force-dynamic";

function parseStatus(value: string | null) {
  switch (value) {
    case "approved":
    case "duplicate":
    case "needs_info":
    case "pending":
    case "rejected":
      return value;
    default:
      return undefined;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const data = await listCompanySubmissions(
    parseStatus(searchParams.get("status")),
  );

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
