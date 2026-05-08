import { NextResponse } from "next/server";
import {
  companySubmissionInputSchema,
  createCompanySubmission,
} from "@/features/startup-map/server/self-service";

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

  const submission = await createCompanySubmission(parsed.data);

  return NextResponse.json(
    {
      submission,
    },
    { status: 201 },
  );
}
