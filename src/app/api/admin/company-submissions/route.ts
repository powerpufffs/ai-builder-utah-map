import { NextResponse } from "next/server";
import { listCompanySubmissions } from "@/features/startup-map/server/self-service";
import { requireCurrentAdmin } from "@/server/auth/admin";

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
  const { response } = await requireCurrentAdmin(request.headers);

  if (response) {
    return response;
  }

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
