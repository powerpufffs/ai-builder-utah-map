import { NextResponse } from "next/server";
import {
  companySubmissionInputSchema,
  createCompanySubmission,
  SelfServiceError,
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
  const submitter = session?.user.email
    ? {
        email: session.user.email.trim().toLowerCase(),
        userId: session.user.id,
      }
    : undefined;

  try {
    const submission = await createCompanySubmission(parsed.data, submitter);

    return NextResponse.json(
      {
        submission,
      },
      { status: 201 },
    );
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
