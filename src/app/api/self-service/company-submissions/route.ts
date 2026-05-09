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
    // #region agent log
    fetch("http://127.0.0.1:7534/ingest/244975af-00a0-4e56-a980-0e7f07cd401d", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "a5326b",
      },
      body: JSON.stringify({
        sessionId: "a5326b",
        runId: "pre-fix",
        hypothesisId: "H1",
        location: "company-submissions/route.ts:POST",
        message: "zod_reject",
        data: {
          fieldErrors: Object.keys(parsed.error.flatten().fieldErrors),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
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

  // #region agent log
  fetch("http://127.0.0.1:7534/ingest/244975af-00a0-4e56-a980-0e7f07cd401d", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "a5326b",
    },
    body: JSON.stringify({
      sessionId: "a5326b",
      runId: "pre-fix",
      hypothesisId: "H2",
      location: "company-submissions/route.ts:POST",
      message: "session",
      data: { sessionPresent: Boolean(submitter?.email) },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  try {
    const submission = await createCompanySubmission(parsed.data, submitter);

    // #region agent log
    fetch("http://127.0.0.1:7534/ingest/244975af-00a0-4e56-a980-0e7f07cd401d", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "a5326b",
      },
      body: JSON.stringify({
        sessionId: "a5326b",
        runId: "pre-fix",
        hypothesisId: "H4",
        location: "company-submissions/route.ts:POST",
        message: "insert_ok",
        data: { idPrefix: submission.id.slice(0, 8) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    return NextResponse.json(
      {
        submission,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof SelfServiceError) {
      // #region agent log
      fetch(
        "http://127.0.0.1:7534/ingest/244975af-00a0-4e56-a980-0e7f07cd401d",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "a5326b",
          },
          body: JSON.stringify({
            sessionId: "a5326b",
            runId: "pre-fix",
            hypothesisId: "H3",
            location: "company-submissions/route.ts:POST",
            message: "self_service_error",
            data: {
              status: error.status,
              code:
                error.message.length > 80
                  ? `${error.message.slice(0, 79)}…`
                  : error.message,
            },
            timestamp: Date.now(),
          }),
        },
      ).catch(() => {});
      // #endregion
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
