import { NextResponse } from "next/server";
import { isBackupJobAuthorized, isBackupJobTokenConfigured } from "@/lib/backup-auth";
import { createAndUploadBackup } from "@/lib/backup";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const token = process.env.BACKUP_JOB_TOKEN;
  if (!isBackupJobTokenConfigured(token)) {
    return NextResponse.json({ error: "خدمة النسخ الاحتياطي غير مهيأة." }, { status: 503 });
  }
  if (!isBackupJobAuthorized(request.headers.get("authorization"), token)) {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  try {
    await createAndUploadBackup();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/internal/backup:", error);
    return NextResponse.json({ error: "تعذر إنشاء النسخة الاحتياطية." }, { status: 503 });
  }
}
