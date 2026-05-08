import { NextResponse } from "next/server";
import { canManageWorkspace, getCurrentAdmin } from "@/server/auth/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getCurrentAdmin(request.headers);

  if (!admin.isAdmin) {
    return NextResponse.json(
      {
        isAdmin: false,
        reason: admin.reason,
        user: admin.user,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  return NextResponse.json(
    {
      isAdmin: true,
      role: admin.role,
      source: admin.source,
      user: admin.user,
      canManageWorkspace: canManageWorkspace(admin.role),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
