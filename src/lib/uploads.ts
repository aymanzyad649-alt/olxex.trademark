import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { MAX_AD_IMAGE_SIZE } from "./constants";

// ثوابت رفع الصور.
const uploadNamePattern = /^[a-f0-9-]+\.(?:jpg|png|webp)$/;
const uploadKeyPrefix = "uploads/";

export class UploadValidationError extends Error {}

// إعدادات S3 لتخزين صور الإعلانات (سحابة، مش محلي).
function getS3Config() {
  const bucket =
    process.env.UPLOADS_S3_BUCKET ?? process.env.BACKUP_S3_BUCKET;
  const region =
    process.env.UPLOADS_S3_REGION ?? process.env.BACKUP_S3_REGION;
  const accessKeyId =
    process.env.UPLOADS_S3_ACCESS_KEY_ID ?? process.env.BACKUP_S3_ACCESS_KEY_ID;
  const secretAccessKey =
    process.env.UPLOADS_S3_SECRET_ACCESS_KEY ?? process.env.BACKUP_S3_SECRET_ACCESS_KEY;
  const endpoint =
    process.env.UPLOADS_S3_ENDPOINT ?? process.env.BACKUP_S3_ENDPOINT;
  const publicUrl = process.env.UPLOADS_S3_PUBLIC_URL;

  if (!bucket || !region || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return { bucket, region, accessKeyId, secretAccessKey, endpoint, publicUrl };
}

let s3Client: S3Client | null = null;
function getS3Client(): S3Client | null {
  const config = getS3Config();
  if (!config) return null;
  if (s3Client) return s3Client;
  s3Client = new S3Client({
    region: config.region,
    ...(config.endpoint && { endpoint: config.endpoint, forcePathStyle: true }),
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return s3Client;
}

function imageType(bytes: Buffer): { mime: string; extension: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", extension: "jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { mime: "image/png", extension: "png" };
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mime: "image/webp", extension: "webp" };
  }
  return null;
}

export async function saveUploadedImage(file: File): Promise<{ path: string; url: string }> {
  if (file.size === 0) {
    throw new UploadValidationError("اختار صورة غير فارغة");
  }
  if (file.size > MAX_AD_IMAGE_SIZE) {
    throw new UploadValidationError("حجم الصورة الواحدة لازم يكون ٤ ميجابايت أو أقل");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const detectedType = imageType(bytes);
  if (!detectedType || (file.type && file.type !== detectedType.mime)) {
    throw new UploadValidationError("نوع الصورة غير مدعوم؛ استخدم JPG أو PNG أو WebP");
  }

  const client = getS3Client();
  const config = getS3Config();
  const filename = `${randomUUID()}.${detectedType.extension}`;
  const key = `${uploadKeyPrefix}${filename}`;

  if (!client || !config) {
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(/*turbopackIgnore: true*/ uploadDirectory, filename), bytes, { flag: "wx" });
    return { path: key, url: `/api/uploads/${filename}` };
  }

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: bytes,
      ContentType: detectedType.mime,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  const url = config.publicUrl
    ? `${config.publicUrl.replace(/\/$/, "")}/${key}`
    : `/api/uploads/${filename}`;

  return { path: key, url };
}

export async function removeUploadedImage(keyOrUrl: string): Promise<void> {
  const client = getS3Client();
  const config = getS3Config();

  // استخرج الـ key من URL أو path
  let key = keyOrUrl;
  const prefix = "/api/uploads/";
  if (key.startsWith(prefix)) {
    key = `${uploadKeyPrefix}${key.slice(prefix.length)}`;
  } else if (config?.publicUrl && key.startsWith(config.publicUrl)) {
    key = key.slice(config.publicUrl.replace(/\/$/, "").length + 1);
  }

  if (!client || !config) {
    const filename = key.startsWith(uploadKeyPrefix) ? key.slice(uploadKeyPrefix.length) : "";
    if (!uploadNamePattern.test(filename)) return;
    try {
      await unlink(path.join(/*turbopackIgnore: true*/ uploadDirectory, filename));
    } catch {
      // ignore missing local files
    }
    return;
  }

  try {
    await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
  } catch {
    // ignore
  }
}

export function getUploadedImageKey(filename: string): string | null {
  if (!uploadNamePattern.test(filename)) return null;
  return `${uploadKeyPrefix}${filename}`;
}

export function getUploadedImageKeyFromUrl(url: string): string | null {
  const prefix = "/api/uploads/";
  if (url.startsWith(prefix)) {
    const filename = url.slice(prefix.length);
    if (!uploadNamePattern.test(filename)) return null;
    return `${uploadKeyPrefix}${filename}`;
  }
  const config = getS3Config();
  if (config?.publicUrl && url.startsWith(config.publicUrl)) {
    return url.slice(config.publicUrl.replace(/\/$/, "").length + 1);
  }
  return null;
}

export async function fetchUploadedImageFromS3(
  filename: string,
): Promise<{ body: ReadableStream; contentType: string; cacheControl: string } | null> {
  const client = getS3Client();
  const config = getS3Config();
  if (!uploadNamePattern.test(filename)) return null;

  if (!client || !config) {
    try {
      const bytes = await readFile(path.join(/*turbopackIgnore: true*/ uploadDirectory, filename));
      const extension = path.extname(filename).toLowerCase();
      const contentType = extension === ".jpg"
        ? "image/jpeg"
        : extension === ".png"
          ? "image/png"
          : "image/webp";
      return {
        body: new Blob([bytes]).stream(),
        contentType,
        cacheControl: "public, max-age=31536000, immutable",
      };
    } catch {
      return null;
    }
  }

  const key = `${uploadKeyPrefix}${filename}`;
  try {
    const response = await client.send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
    if (!response.Body) return null;
    return {
      body: response.Body.transformToWebStream(),
      contentType: response.ContentType ?? "application/octet-stream",
      cacheControl: response.CacheControl ?? "public, max-age=31536000, immutable",
    };
  } catch {
    return null;
  }
}

// compat: uploadDirectory string (used by backup.ts if still referenced)
export const uploadDirectory = process.env.UPLOADS_DIR ?? "./data/uploads";
