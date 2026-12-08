import { NextResponse } from "next/server";
import { fetchUploadedImageFromS3 } from "@/lib/uploads";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;

  const image = await fetchUploadedImageFromS3(filename);
  if (!image) {
    return NextResponse.json({ error: "الصورة غير موجودة" }, { status: 404 });
  }

  return new NextResponse(image.body, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": image.cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}