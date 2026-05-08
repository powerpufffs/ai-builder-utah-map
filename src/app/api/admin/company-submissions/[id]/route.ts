import { NextResponse } from "next/server";
import {
  reviewCompanySubmission,
  reviewSubmissionInputSchema,
} from "@/features/startup-map/server/self-service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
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

  const result = await reviewCompanySubmission(id, parsed.data);

  if (!result) {
    return NextResponse.json(
      { error: "Company submission not found." },
      { status: 404 },
    );
  }

  return NextResponse.json(result);
}
