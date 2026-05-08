import { NextResponse } from "next/server";
import {
  companySubmissionInputSchema,
  createCompanySubmission,
} from "@/features/startup-map/server/self-service";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = companySubmissionInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid company submission.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const session = await auth.api.getSession({ headers: request.headers });
  const submission = await createCompanySubmission(
    parsed.data,
    session?.user.email
      ? {
          email: session.user.email,
          userId: session.user.id,
        }
      : undefined,
  );

  return NextResponse.json(
    {
      submission,
    },
    { status: 201 },
  );
}
