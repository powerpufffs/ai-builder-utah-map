import { NextResponse } from "next/server";
import {
  listCompanyOwnerships,
  overrideCompanyOwnership,
  ownershipOverrideInputSchema,
  SelfServiceError,
} from "@/features/startup-map/server/self-service";
import { canManageWorkspace, requireCurrentAdmin } from "@/server/auth/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { response } = await requireCurrentAdmin(request.headers);

  if (response) {
    return response;
  }

  const ownerships = await listCompanyOwnerships();

  return NextResponse.json(
    { ownerships },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  const { admin, response } = await requireCurrentAdmin(request.headers);

  if (response) {
    return response;
  }

  if (!canManageWorkspace(admin.role)) {
    return NextResponse.json(
      { error: "Owner or admin access required." },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ownershipOverrideInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid ownership override.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const result = await overrideCompanyOwnership(parsed.data, {
      email: admin.user.email,
      userId: admin.user.id,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof SelfServiceError) {
      return NextResponse.json(
        {
          error: error.message,
        },
        { status: error.status },
      );
    }

    throw error;
  }
}
