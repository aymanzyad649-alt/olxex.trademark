import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { MAX_AD_IMAGE_SIZE } from "./constants";

const uploadDirectory =
  process.env.UPLOADS_DIR ??
  (process.env.RAILWAY_VOLUME_MOUNT_PATH
    ? path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, "uploads")
    : path.join(tmpdir(), "olxex-uploads"));

const uploadNamePattern = /^[a-f0-9-]+\.(?:jpg|png|webp)$/;

export class UploadValidationError extends Error {}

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

  await mkdir(uploadDirectory, { recursive: true });
  const filename = `${randomUUID()}.${detectedType.extension}`;
  const filePath = path.join(/*turbopackIgnore: true*/ uploadDirectory, filename);
  await writeFile(filePath, bytes, { flag: "wx" });

  return { path: filePath, url: `/api/uploads/${filename}` };
}

export async function removeUploadedImage(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch (error) {
    if (
      typeof error !== "object" ||
      error === null ||
      !("code" in error) ||
      error.code !== "ENOENT"
    ) {
      throw error;
    }
  }
}

export function getUploadedImagePath(filename: string): string | null {
  if (!uploadNamePattern.test(filename)) return null;
  return path.join(/*turbopackIgnore: true*/ uploadDirectory, filename);
}

export function getUploadedImagePathFromUrl(url: string): string | null {
  const prefix = "/api/uploads/";
  if (!url.startsWith(prefix)) return null;
  return getUploadedImagePath(url.slice(prefix.length));
}

export { uploadDirectory };
