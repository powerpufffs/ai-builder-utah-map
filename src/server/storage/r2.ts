import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";

const DEFAULT_R2_ACCOUNT_ID = "3a3a9ada6700289a789f357cea76dfc6";
const DEFAULT_R2_BUCKET = "ai-builders-2026";

let r2Client: S3Client | null = null;

export type R2ObjectInput = {
  body: Buffer;
  contentType: string;
  key: string;
  metadata?: Record<string, string> | undefined;
};

export type R2ObjectResult = {
  body: Uint8Array | null;
  byteSize: number | null;
  contentType: string | null;
};

export class R2ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "R2ConfigurationError";
  }
}

function envValue(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key]?.trim();

    if (value) {
      return value;
    }
  }

  return null;
}

export function getR2Bucket() {
  return envValue("R2_BUCKET", "CLOUDFLARE_R2_BUCKET") ?? DEFAULT_R2_BUCKET;
}

function getR2Endpoint() {
  const configured = envValue("R2_ENDPOINT", "CLOUDFLARE_R2_ENDPOINT");

  if (configured) {
    return configured;
  }

  const accountId =
    envValue("R2_ACCOUNT_ID", "CLOUDFLARE_R2_ACCOUNT_ID") ??
    DEFAULT_R2_ACCOUNT_ID;

  return `https://${accountId}.r2.cloudflarestorage.com`;
}

function getR2Credentials() {
  const accessKeyId = envValue(
    "R2_ACCESS_KEY_ID",
    "CLOUDFLARE_R2_ACCESS_KEY_ID",
    "AWS_ACCESS_KEY_ID",
  );
  const secretAccessKey = envValue(
    "R2_SECRET_ACCESS_KEY",
    "CLOUDFLARE_R2_SECRET_ACCESS_KEY",
    "AWS_SECRET_ACCESS_KEY",
  );

  if (!accessKeyId || !secretAccessKey) {
    throw new R2ConfigurationError(
      "R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are required for picture uploads.",
    );
  }

  return { accessKeyId, secretAccessKey };
}

function getR2Client() {
  if (r2Client) {
    return r2Client;
  }

  r2Client = new S3Client({
    credentials: getR2Credentials(),
    endpoint: getR2Endpoint(),
    forcePathStyle: true,
    region: "auto",
  });

  return r2Client;
}

function hasTransformToByteArray(
  body: GetObjectCommandOutput["Body"],
): body is GetObjectCommandOutput["Body"] & {
  transformToByteArray: () => Promise<Uint8Array>;
} {
  return (
    Boolean(body) &&
    typeof body === "object" &&
    "transformToByteArray" in body &&
    typeof body.transformToByteArray === "function"
  );
}

async function toBytes(body: GetObjectCommandOutput["Body"]) {
  if (!body) {
    return null;
  }

  if (hasTransformToByteArray(body)) {
    return body.transformToByteArray();
  }

  return null;
}

export async function putR2Object({
  body,
  contentType,
  key,
  metadata,
}: R2ObjectInput) {
  await getR2Client().send(
    new PutObjectCommand({
      Body: body,
      Bucket: getR2Bucket(),
      CacheControl: "public, max-age=31536000, immutable",
      ContentLength: body.byteLength,
      ContentType: contentType,
      Key: key,
      Metadata: metadata,
    }),
  );
}

export async function getR2Object(key: string): Promise<R2ObjectResult> {
  const response = await getR2Client().send(
    new GetObjectCommand({
      Bucket: getR2Bucket(),
      Key: key,
    }),
  );

  return {
    body: await toBytes(response.Body),
    byteSize: response.ContentLength ?? null,
    contentType: response.ContentType ?? null,
  };
}
