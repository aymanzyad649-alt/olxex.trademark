import nodemailer from "nodemailer";
import { OTP_TTL_MINUTES } from "./otp";

export class EmailConfigurationError extends Error {
  constructor(message = "خدمة إرسال البريد غير مهيأة حاليًا.") {
    super(message);
    this.name = "EmailConfigurationError";
  }
}

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = (process.env.SMTP_USER ?? process.env.GMAIL_USER)?.trim();
  const pass = process.env.SMTP_PASS ?? process.env.GMAIL_APP_PASSWORD;
  const from = (process.env.EMAIL_FROM ?? user)?.trim();

  if (host && user && pass && from) {
    const port = Number(process.env.SMTP_PORT || "587");
    const secure =
      process.env.SMTP_SECURE === "true" ||
      (process.env.SMTP_SECURE !== "false" && port === 465);
    return {
      host,
      port: Number.isFinite(port) && port > 0 ? port : 587,
      secure,
      user,
      pass,
      from,
    };
  }

  // اختصار عملي لحساب Gmail عبر App Password
  if (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD) {
    const gmailUser = process.env.GMAIL_USER.trim();
    return {
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: gmailUser,
      pass: process.env.GMAIL_APP_PASSWORD,
      from: process.env.EMAIL_FROM?.trim() || `"أوكليكس" <${gmailUser}>`,
    };
  }

  return null;
}

// هل بيانات SMTP متظبطة؟ بنستخدمها في وضع التطوير عشان نعرض الرمز
// في الواجهة بدل ما يضيع في لوج السيرفر.
export function isEmailConfigured(): boolean {
  return getSmtpConfig() !== null;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendVerificationOtpEmail({
  to,
  name,
  code,
}: {
  to: string;
  name: string;
  code: string;
}): Promise<void> {
  const config = getSmtpConfig();

  if (!config) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[DEV OTP] ${to} -> ${code} (valid ${OTP_TTL_MINUTES}m)`);
      return;
    }
    throw new EmailConfigurationError(
      "خدمة إرسال البريد غير مهيأة حاليًا؛ يرجى إعداد متغيرات SMTP أو Gmail على الخادم.",
    );
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });

  const safeName = escapeHtml(name.trim() || "مستخدم أوكليكس");
  const safeCode = escapeHtml(code);

  await transporter.sendMail({
    from: config.from,
    to,
    subject: `رمز التحقق الخاص بك في أوكليكس: ${code}`,
    text: [
      `أهلًا ${name.trim() || "بك"}،`,
      "",
      `رمز التحقق الخاص بك لتفعيل حسابك في أوكليكس هو: ${code}`,
      `هذا الرمز صالح لمرة واحدة فقط ولمدة ${OTP_TTL_MINUTES} دقائق.`,
      "",
      "إذا لم تطلب إنشاء حساب، يمكنك تجاهل هذه الرسالة.",
    ].join("\n"),
    html: `
      <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#f5efe4; padding:24px; color:#211b14;">
        <div style="max-width:480px; margin:0 auto; background:#fffdf8; border:1px solid #e2d8c7; border-top:3px solid #b58a44; border-radius:12px; padding:28px;">
          <h1 style="margin:0 0 12px; color:#6d1f2b; font-size:24px;">أوكليكس</h1>
          <p style="margin:0 0 12px; font-size:15px;">أهلًا ${safeName}،</p>
          <p style="margin:0 0 20px; font-size:14px; line-height:1.7; color:#71685c;">
            استخدم رمز التحقق التالي لتفعيل بريدك الإلكتروني وإتمام التسجيل لأول مرة:
          </p>
          <div dir="ltr" style="margin:0 auto 20px; padding:16px; text-align:center; background:#ebe2d2; border:1px solid #e2d8c7; border-radius:10px; font-size:30px; font-weight:bold; letter-spacing:8px; color:#6d1f2b;">
            ${safeCode}
          </div>
          <p style="margin:0 0 8px; font-size:12px; color:#71685c;">
            هذا الرمز صالح <strong>لمرة واحدة فقط</strong> ولمدة ${OTP_TTL_MINUTES} دقائق.
          </p>
          <p style="margin:0; font-size:12px; color:#71685c;">
            إذا لم تطلب إنشاء حساب على أوكليكس، يمكنك تجاهل هذه الرسالة بأمان.
          </p>
        </div>
      </div>
    `,
  });
}
