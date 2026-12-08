import { timingSafeEqual } from "node:crypto";

export function isBackupJobTokenConfigured(token: string | undefined): token is string {
  return Boolean(token && token.length >= 32);
}

export function isBackupJobAuthorized(
  authorization: string | null,
  expectedToken: string,
): boolean {
  if (!authorization?.startsWith("Bearer ")) return false;

  const provided = Buffer.from(authorization.slice("Bearer ".length));
  const expected = Buffer.from(expectedToken);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
