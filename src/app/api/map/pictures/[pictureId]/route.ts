import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { pictures } from "@/server/db/schema";
import { getR2Object, R2ConfigurationError } from "@/server/storage/r2";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function bytesToStream(bytes: Uint8Array) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ pictureId: string }> },
) {
  const { pictureId } = await params;
  const [picture] = await getDb()
    .select({
      byteSize: pictures.byteSize,
      contentType: pictures.contentType,
      objectKey: pictures.objectKey,
    })
    .from(pictures)
    .where(eq(pictures.id, pictureId))
    .limit(1);

  if (!picture) {
    return NextResponse.json({ error: "Picture not found." }, { status: 404 });
  }

  try {
    const object = await getR2Object(picture.objectKey);

    if (!object.body) {
      return NextResponse.json(
        { error: "Picture body unavailable." },
        { status: 502 },
      );
    }

    const byteSize = object.byteSize ?? picture.byteSize;

    return new Response(bytesToStream(object.body), {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control":
          "public, s-maxage=86400, stale-while-revalidate=604800",
        "Content-Length": byteSize.toString(),
        "Content-Type": object.contentType ?? picture.contentType,
      },
    });
  } catch (error) {
    if (error instanceof R2ConfigurationError) {
      return NextResponse.json(
        { error: error.message },
        {
          status: 503,
        },
      );
    }

    throw error;
  }
}
