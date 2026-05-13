import { Buffer } from "node:buffer";
import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/server/auth/admin";
import { getDb } from "@/server/db/client";
import {
  companies,
  companyPictures,
  pictures,
  verificationStatusEnum,
} from "@/server/db/schema";
import {
  getR2Bucket,
  putR2Object,
  R2ConfigurationError,
} from "@/server/storage/r2";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_UPLOAD_COUNT = 8;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type VerificationStatus = (typeof verificationStatusEnum.enumValues)[number];
type PictureResponse = ReturnType<typeof pictureResponse>;

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function sanitizeFilename(filename: string) {
  const cleaned = filename
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);

  return cleaned || "company-photo";
}

function uploadedFiles(formData: FormData) {
  const files = formData
    .getAll("photos")
    .concat(formData.getAll("file"))
    .filter((value): value is File => value instanceof File && value.size > 0);

  return files.slice(0, MAX_UPLOAD_COUNT);
}

function validateFile(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `${file.name || "Photo"} must be a PNG, JPG, WebP, or GIF.`;
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return `${file.name || "Photo"} must be smaller than 8MB.`;
  }

  return null;
}

function pictureResponse(picture: {
  altText: string | null;
  byteSize: number;
  caption: string | null;
  contentType: string;
  createdAt: Date | string;
  id: string;
  sortOrder: number;
  verificationStatus: VerificationStatus;
}) {
  return {
    altText: picture.altText,
    byteSize: picture.byteSize,
    caption: picture.caption,
    contentType: picture.contentType,
    id: picture.id,
    imageUrl: `/api/map/pictures/${picture.id}`,
    sortOrder: picture.sortOrder,
    uploadedAt: new Date(picture.createdAt).toISOString(),
    verificationStatus: picture.verificationStatus,
  };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ companyId: string }> },
) {
  const { companyId } = await params;
  const db = getDb();
  const [company] = await db
    .select({ id: companies.id, name: companies.name })
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const companyRecord = company;
  const formData = await request.formData().catch(() => null);

  if (!formData) {
    return NextResponse.json(
      { error: "Upload must use multipart form data." },
      { status: 400 },
    );
  }

  const files = uploadedFiles(formData);

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Choose at least one photo to upload." },
      { status: 400 },
    );
  }

  const fileError = files.map(validateFile).find(Boolean);

  if (fileError) {
    return NextResponse.json({ error: fileError }, { status: 400 });
  }

  const currentAdmin = await getCurrentAdmin(request.headers);
  const uploader = currentAdmin.user;

  if (!uploader) {
    return NextResponse.json(
      { error: "Sign in before uploading company photos." },
      { status: 401 },
    );
  }

  const verificationStatus: VerificationStatus = currentAdmin.isAdmin
    ? "state_reviewed"
    : "pending";
  const [latestPicture] = await db
    .select({ sortOrder: companyPictures.sortOrder })
    .from(companyPictures)
    .where(eq(companyPictures.companyId, companyRecord.id))
    .orderBy(desc(companyPictures.sortOrder))
    .limit(1);
  const sortOrder = (latestPicture?.sortOrder ?? -1) + 1;
  const bucket = getR2Bucket();
  const caption = stringValue(formData, "caption") || null;
  const altText =
    stringValue(formData, "altText") || `${companyRecord.name} company photo`;

  async function uploadFile(file: File, fileSortOrder: number) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const filename = sanitizeFilename(file.name);
    const key = [
      "companies",
      companyRecord.id,
      "gallery",
      `${crypto.randomUUID()}-${filename}`,
    ].join("/");

    await putR2Object({
      body: bytes,
      contentType: file.type,
      key,
      metadata: {
        company_id: companyRecord.id,
        original_filename: filename,
      },
    });

    const [picture] = await db
      .insert(pictures)
      .values({
        bucket,
        byteSize: bytes.byteLength,
        contentType: file.type,
        metadata: {
          source: "profile_gallery_upload",
        },
        objectKey: key,
        originalFilename: filename,
        uploadedByEmail: uploader?.email ?? null,
        uploadedByUserId: uploader?.id ?? null,
      })
      .returning({
        byteSize: pictures.byteSize,
        contentType: pictures.contentType,
        createdAt: pictures.createdAt,
        id: pictures.id,
      });

    if (!picture) {
      throw new Error("Picture insert did not return a row.");
    }

    await db.insert(companyPictures).values({
      altText,
      caption,
      companyId: companyRecord.id,
      pictureId: picture.id,
      sortOrder: fileSortOrder,
      verificationStatus,
    });

    return pictureResponse({
      ...picture,
      altText,
      caption,
      sortOrder: fileSortOrder,
      verificationStatus,
    });
  }

  try {
    const uploaded: PictureResponse[] = await Promise.all(
      files.map((file, index) => uploadFile(file, sortOrder + index)),
    );

    return NextResponse.json({ pictures: uploaded }, { status: 201 });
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
