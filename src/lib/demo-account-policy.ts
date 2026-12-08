const demoAccountEmails = new Set(["demo@olx.local", "sara@olx.local"]);

export function isDemoAccountDisabled(
  email: string | null | undefined,
  environment = process.env.NODE_ENV,
): boolean {
  return environment === "production" && demoAccountEmails.has(email?.trim().toLowerCase() ?? "");
}
