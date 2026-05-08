import { NextResponse } from "next/server";
import {
  createWorkspaceAdmin,
  listWorkspaceAdmins,
  workspaceAdminInputSchema,
} from "@/features/startup-map/server/self-service";
import { canManageWorkspace, requireCurrentAdmin } from "@/server/auth/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { response } = await requireCurrentAdmin(request.headers);

  if (response) {
    return response;
  }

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

  const createdAdmin = await createWorkspaceAdmin(parsed.data, {
    email: admin.user.email,
    userId: admin.user.id,
  });

  return NextResponse.json(
    {
      admin: createdAdmin,
    },
    { status: 201 },
  );
}
