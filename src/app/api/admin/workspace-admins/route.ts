import { NextResponse } from "next/server";
import {
  createWorkspaceAdmin,
  listWorkspaceAdmins,
  workspaceAdminInputSchema,
} from "@/features/startup-map/server/self-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const admins = await listWorkspaceAdmins();

  return NextResponse.json(
    {
      admins,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = workspaceAdminInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid workspace admin.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const admin = await createWorkspaceAdmin(parsed.data);

  return NextResponse.json(
    {
      admin,
    },
    { status: 201 },
  );
}
