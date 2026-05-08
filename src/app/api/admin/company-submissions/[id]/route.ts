import { NextResponse } from "next/server";
import {
  reviewCompanySubmission,
  reviewSubmissionInputSchema,
} from "@/features/startup-map/server/self-service";
import { requireCurrentAdmin } from "@/server/auth/admin";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { admin, response } = await requireCurrentAdmin(request.headers);

  if (response) {
    return response;
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = reviewSubmissionInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid review action.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const result = await reviewCompanySubmission(id, parsed.data, {
    email: admin.user.email,
    userId: admin.user.id,
  });

  if (!result) {
    return NextResponse.json(
      { error: "Company submission not found." },
      { status: 404 },
    );
  }

  return NextResponse.json(result);
}
