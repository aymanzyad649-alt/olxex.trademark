import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getUploadedImagePath } from "@/lib/uploads";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  const filePath = getUploadedImagePath(filename);

  if (!filePath) {
    return NextResponse.json({ error: "الصورة غير موجودة" }, { status: 404 });
  }

  try {
    const image = await readFile(filePath);
    const extension = filename.split(".").pop();
    const contentType =
      extension === "jpg" ? "image/jpeg" : extension === "png" ? "image/png" : "image/webp";

    return new NextResponse(image, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return NextResponse.json({ error: "الصورة غير موجودة" }, { status: 404 });
    }
    throw error;
  }
}
