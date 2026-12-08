import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const KEY_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const LEGACY_KEY_ID = "legacy";

export function validateBackupIntegritySecret(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("BACKUP_INTEGRITY_SECRET must be at least 32 bytes.");
  }
  return secret;
}

export function getBackupIntegrityKeys(environment = process.env) {
  const keys = Object.create(null);
  const serializedKeys = environment.BACKUP_INTEGRITY_KEYS;
  if (serializedKeys) {
    let parsedKeys;
    try {
      parsedKeys = JSON.parse(serializedKeys);
    } catch {
      throw new Error("BACKUP_INTEGRITY_KEYS must be a JSON object of key IDs to secret values.");
    }
    if (
      typeof parsedKeys !== "object" ||
      parsedKeys === null ||
      Array.isArray(parsedKeys)
    ) {
      throw new Error("BACKUP_INTEGRITY_KEYS must be a JSON object of key IDs to secret values.");
    }
    for (const [keyId, secret] of Object.entries(parsedKeys)) {
      if (!KEY_ID_PATTERN.test(keyId)) {
        throw new Error("BACKUP_INTEGRITY_KEYS contains an invalid key ID.");
      }
      keys[keyId] = validateBackupIntegritySecret(secret);
    }
  }

  if (environment.BACKUP_INTEGRITY_SECRET && !keys[LEGACY_KEY_ID]) {
    keys[LEGACY_KEY_ID] = validateBackupIntegritySecret(environment.BACKUP_INTEGRITY_SECRET);
  }
  return keys;
}

export function getActiveBackupIntegrityKey(environment = process.env) {
  const keys = getBackupIntegrityKeys(environment);
  const keyId = environment.BACKUP_INTEGRITY_ACTIVE_KEY_ID || LEGACY_KEY_ID;
  if (!KEY_ID_PATTERN.test(keyId)) {
    throw new Error("BACKUP_INTEGRITY_ACTIVE_KEY_ID is invalid.");
  }
  const secret = keys[keyId];
  if (!secret) {
    throw new Error(`No integrity key is configured for active key ID "${keyId}".`);
  }
  return { keyId, secret };
}

export function validateBackupS3Endpoint(endpoint) {
  if (!endpoint) return undefined;

  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch {
    throw new Error("BACKUP_S3_ENDPOINT must be a valid HTTPS URL.");
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const localHttp =
    parsed.protocol === "http:" &&
    (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1");
  if (parsed.protocol !== "https:" && !localHttp) {
    throw new Error("BACKUP_S3_ENDPOINT must use HTTPS except for a loopback development endpoint.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("BACKUP_S3_ENDPOINT must not contain embedded credentials.");
  }
  return endpoint;
}

export async function sha256File(filePath) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk);
  }
  return hash.digest("hex");
}

function isSafeUploadPath(filePath) {
  if (!filePath.startsWith("uploads/") || filePath.includes("\\")) return false;
  const segments = filePath.split("/");
  return segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

async function collectUploadHashes(uploadsPath) {
  const hashes = {};

  async function visit(directoryPath, relativeDirectory) {
    const entries = await readdir(directoryPath, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name, "en"));

    for (const entry of entries) {
      const relativePath = relativeDirectory
        ? `${relativeDirectory}/${entry.name}`
        : entry.name;
      const filePath = path.join(directoryPath, entry.name);
      if (entry.isDirectory()) {
        await visit(filePath, relativePath);
      } else if (entry.isFile()) {
        const manifestPath = `uploads/${relativePath}`;
        if (!isSafeUploadPath(manifestPath)) {
          throw new Error(`Unsupported upload path in backup: ${manifestPath}`);
        }
        hashes[manifestPath] = await sha256File(filePath);
      } else {
        throw new Error(`Unsupported filesystem entry in uploads: ${relativePath}`);
      }
    }
  }

  await visit(uploadsPath, "");
  return Object.fromEntries(
    Object.entries(hashes).sort(([left], [right]) => left.localeCompare(right, "en")),
  );
}

function canonicalManifest({ version, keyId, archiveSha256, databaseSha256, uploads }) {
  const sortedUploads = Object.fromEntries(
    Object.entries(uploads).sort(([left], [right]) => left.localeCompare(right, "en")),
  );
  return version === 1
    ? JSON.stringify({ version, archiveSha256, databaseSha256, uploads: sortedUploads })
    : JSON.stringify({ version, keyId, archiveSha256, databaseSha256, uploads: sortedUploads });
}

export async function createBackupManifest({
  archivePath,
  databasePath,
  uploadsPath,
  secret,
  keyId = LEGACY_KEY_ID,
  version = 2,
}) {
  validateBackupIntegritySecret(secret);
  if (version !== 1 && version !== 2) {
    throw new Error("Unsupported backup integrity manifest version.");
  }
  if (version === 2 && !KEY_ID_PATTERN.test(keyId)) {
    throw new Error("Backup integrity key ID is invalid.");
  }
  const unsignedManifest = {
    version,
    ...(version === 2 && { keyId }),
    archiveSha256: await sha256File(archivePath),
    databaseSha256: await sha256File(databasePath),
    uploads: await collectUploadHashes(uploadsPath),
  };
  const signature = createHmac("sha256", secret)
    .update(canonicalManifest(unsignedManifest))
    .digest("hex");
  return { ...unsignedManifest, signature };
}

function resolveManifestSecret(manifest, keyConfiguration) {
  if (typeof keyConfiguration === "string") {
    return validateBackupIntegritySecret(keyConfiguration);
  }
  const keyId = manifest.version === 1 ? LEGACY_KEY_ID : manifest.keyId;
  const keys = getBackupIntegrityKeys(keyConfiguration ?? process.env);
  const secret = keys[keyId];
  if (!secret) {
    throw new Error(`Missing historical integrity key "${keyId}" in BACKUP_INTEGRITY_KEYS.`);
  }
  return secret;
}

/**
 * @param {unknown} manifest
 * @param {string | NodeJS.ProcessEnv} [keyConfiguration]
 */
export function verifyBackupManifest(manifest, keyConfiguration = process.env) {
  if (
    typeof manifest !== "object" ||
    manifest === null ||
    Array.isArray(manifest) ||
    (manifest.version !== 1 && manifest.version !== 2) ||
    (manifest.version === 2 &&
      (typeof manifest.keyId !== "string" || !KEY_ID_PATTERN.test(manifest.keyId))) ||
    typeof manifest.archiveSha256 !== "string" ||
    !SHA256_PATTERN.test(manifest.archiveSha256) ||
    typeof manifest.databaseSha256 !== "string" ||
    !SHA256_PATTERN.test(manifest.databaseSha256) ||
    typeof manifest.signature !== "string" ||
    !SHA256_PATTERN.test(manifest.signature) ||
    typeof manifest.uploads !== "object" ||
    manifest.uploads === null ||
    Array.isArray(manifest.uploads)
  ) {
    throw new Error("Backup integrity manifest is invalid.");
  }

  const allowedKeys = manifest.version === 1
    ? ["archiveSha256", "databaseSha256", "signature", "uploads", "version"]
    : ["archiveSha256", "databaseSha256", "keyId", "signature", "uploads", "version"];
  if (Object.keys(manifest).sort().join(",") !== allowedKeys.join(",")) {
    throw new Error("Backup integrity manifest has unexpected fields.");
  }

  const uploads = {};
  for (const [filePath, digest] of Object.entries(manifest.uploads)) {
    if (!isSafeUploadPath(filePath) || typeof digest !== "string" || !SHA256_PATTERN.test(digest)) {
      throw new Error("Backup integrity manifest contains an invalid upload entry.");
    }
    uploads[filePath] = digest;
  }
  const unsignedManifest = {
    version: manifest.version,
    ...(manifest.version === 2 && { keyId: manifest.keyId }),
    archiveSha256: manifest.archiveSha256,
    databaseSha256: manifest.databaseSha256,
    uploads: Object.fromEntries(
      Object.entries(uploads).sort(([left], [right]) => left.localeCompare(right, "en")),
    ),
  };
  const secret = resolveManifestSecret(unsignedManifest, keyConfiguration);
  const expected = createHmac("sha256", secret)
    .update(canonicalManifest(unsignedManifest))
    .digest();
  const actual = Buffer.from(manifest.signature, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new Error("Backup integrity manifest authentication failed.");
  }
  return { ...unsignedManifest, signature: manifest.signature };
}

export async function verifyBackupArchive(archivePath, manifest) {
  if ((await sha256File(archivePath)) !== manifest.archiveSha256) {
    throw new Error("Backup archive SHA-256 verification failed.");
  }
}

export async function verifyRestoredBackupFiles(databasePath, uploadsPath, manifest) {
  if ((await sha256File(databasePath)) !== manifest.databaseSha256) {
    throw new Error("Restored database SHA-256 verification failed.");
  }

  const actualUploads = await collectUploadHashes(uploadsPath);
  const expectedPaths = Object.keys(manifest.uploads).sort();
  const actualPaths = Object.keys(actualUploads).sort();
  if (
    expectedPaths.length !== actualPaths.length ||
    expectedPaths.some((filePath, index) => filePath !== actualPaths[index])
  ) {
    throw new Error("Restored uploads do not match the backup integrity manifest.");
  }
  for (const filePath of expectedPaths) {
    if (actualUploads[filePath] !== manifest.uploads[filePath]) {
      throw new Error(`Restored upload SHA-256 verification failed: ${filePath}`);
    }
  }
}
