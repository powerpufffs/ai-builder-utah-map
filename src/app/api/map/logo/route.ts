import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { mediaAssets } from "@/server/db/schema";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const APPROVED_LOGO_URLS = new Set<string>();
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const BADGE_SIZE = 128;
const BADGE_LOGO_PADDING = 24;

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

async function isApprovedLogoUrl(url: string) {
  if (APPROVED_LOGO_URLS.has(url)) {
    return true;
  }

  const [asset] = await getDb()
    .select({ id: mediaAssets.id })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.assetType, "logo"), eq(mediaAssets.url, url)))
    .limit(1);

  if (asset) {
    APPROVED_LOGO_URLS.add(url);
  }

  return Boolean(asset);
}

function toBase64(bytes: ArrayBuffer) {
  return Buffer.from(bytes).toString("base64");
}

function buildLogoBadgeSvg(bytes: ArrayBuffer, contentType: string) {
  const encodedLogo = toBase64(bytes);
  const logoSize = BADGE_SIZE - BADGE_LOGO_PADDING * 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_SIZE}" height="${BADGE_SIZE}" viewBox="0 0 ${BADGE_SIZE} ${BADGE_SIZE}">
  <defs>
    <clipPath id="badgeClip">
      <circle cx="64" cy="64" r="58"/>
    </clipPath>
  </defs>
  <circle cx="64" cy="64" r="58" fill="#eef8ff"/>
  <circle cx="64" cy="64" r="57" fill="none" stroke="#8ecbff" stroke-width="5"/>
  <image href="data:${contentType};base64,${encodedLogo}" x="${BADGE_LOGO_PADDING}" y="${BADGE_LOGO_PADDING}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#badgeClip)"/>
</svg>`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const logoUrl = searchParams.get("url");

  if (!logoUrl || !isHttpUrl(logoUrl)) {
    return NextResponse.json({ error: "Invalid logo URL." }, { status: 400 });
  }

  const isApproved = await isApprovedLogoUrl(logoUrl);

  if (!isApproved) {
    return NextResponse.json({ error: "Logo URL not found." }, { status: 404 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const logoResponse = await fetch(logoUrl, {
      headers: {
        Accept:
          "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        "User-Agent": "StartupStateUtahMap/1.0 (+https://startup.utah.gov)",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    if (!logoResponse.ok) {
      return NextResponse.json(
        { error: "Logo host returned an error." },
        { status: 502 },
      );
    }

    const contentType =
      logoResponse.headers.get("content-type")?.split(";")[0]?.trim() ??
      "image/png";

    if (!contentType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Logo response was not an image." },
        { status: 415 },
      );
    }

    const body = await logoResponse.arrayBuffer();

    if (body.byteLength > MAX_LOGO_BYTES) {
      return NextResponse.json(
        { error: "Logo response was too large." },
        { status: 413 },
      );
    }

    const fit = searchParams.get("fit");

    if (fit === "circle") {
      const badge = buildLogoBadgeSvg(body, contentType);

      return new Response(badge, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control":
            "public, s-maxage=86400, stale-while-revalidate=604800",
          "Content-Length": Buffer.byteLength(badge).toString(),
          "Content-Type": "image/svg+xml; charset=utf-8",
        },
      });
    }

    return new Response(body, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control":
          "public, s-maxage=86400, stale-while-revalidate=604800",
        "Content-Length": body.byteLength.toString(),
        "Content-Type": contentType,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch logo." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
