import { spawnSync } from "node:child_process";
import {
  appendFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import * as tar from "tar";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createBackupArchive,
} from "../src/lib/backup";
import {
  createBackupManifest,
  getActiveBackupIntegrityKey,
  validateBackupS3Endpoint,
  verifyBackupManifest,
  verifyRestoredBackupFiles,
} from "../scripts/backup-integrity.mjs";
import {
  isBackupJobAuthorized,
  isBackupJobTokenConfigured,
} from "../src/lib/backup-auth";

const testIntegritySecret = "phase-four-test-integrity-secret-0123456789";
const temporaryDirectories: string[] = [];

async function createTestDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), "olxex-backup-recovery-test-"));
  temporaryDirectories.push(directory);
  return directory;
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await readFile(filePath);
    return true;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return false;
    }
    try {
      await readdir(filePath);
      return true;
    } catch (directoryError) {
      if (
        typeof directoryError === "object" &&
        directoryError !== null &&
        "code" in directoryError &&
        directoryError.code === "ENOENT"
      ) {
        return false;
      }
      throw directoryError;
    }
  }
}

function runRestore(
  archivePath: string,
  restoreDirectory: string,
  options: {
    secret?: string;
    keys?: Record<string, string>;
    activeKeyId?: string;
    allowLegacyUnsigned?: boolean;
  } = {},
) {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: "test",
    RESTORE_DIR: restoreDirectory,
  };
  delete env.BACKUP_INTEGRITY_SECRET;
  delete env.BACKUP_INTEGRITY_KEYS;
  delete env.BACKUP_INTEGRITY_ACTIVE_KEY_ID;
  if (options.secret) env.BACKUP_INTEGRITY_SECRET = options.secret;
  if (options.keys) env.BACKUP_INTEGRITY_KEYS = JSON.stringify(options.keys);
  if (options.activeKeyId) env.BACKUP_INTEGRITY_ACTIVE_KEY_ID = options.activeKeyId;

  const args = [path.resolve("scripts/restore-backup.mjs"), archivePath];
  if (options.allowLegacyUnsigned) args.push("--allow-legacy-unsigned");
  return spawnSync(process.execPath, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    env,
  });
}

async function createSqliteDatabase(databasePath: string): Promise<void> {
  const prisma = new PrismaClient({
    datasources: { db: { url: `file:${databasePath.replace(/\\/g, "/")}` } },
  });
  try {
    await prisma.$queryRaw`SELECT 1`;
  } finally {
    await prisma.$disconnect();
  }
}

async function createSyntheticBackup(
  root: string,
  options: {
    version?: 1 | 2;
    keyId?: string;
    secret?: string;
    signed?: boolean;
    validDatabase?: boolean;
    includeUpload?: boolean;
    expectedUploadsPath?: string;
  } = {},
): Promise<{ archivePath: string; manifestPath: string }> {
  const stageDirectory = path.join(root, `stage-${Math.random().toString(16).slice(2)}`);
  const uploadsPath = path.join(stageDirectory, "uploads");
  const databasePath = path.join(stageDirectory, "database.sqlite");
  await mkdir(uploadsPath, { recursive: true });
  if (options.validDatabase === false) {
    await writeFile(databasePath, "not a SQLite database");
  } else {
    await createSqliteDatabase(databasePath);
  }
  if (options.includeUpload !== false) {
    await writeFile(path.join(uploadsPath, "fixture.jpg"), "synthetic-image");
  }

  const archivePath = path.join(root, `backup-${path.basename(stageDirectory)}.tar.gz`);
  const manifestPath = `${archivePath}.manifest.json`;
  await tar.create(
    { file: archivePath, cwd: stageDirectory, gzip: true, portable: true },
    ["database.sqlite", "uploads"],
  );
  if (options.signed !== false) {
    const manifest = await createBackupManifest({
      archivePath,
      databasePath,
      uploadsPath: options.expectedUploadsPath ?? uploadsPath,
      secret: options.secret ?? testIntegritySecret,
      keyId: options.keyId ?? "legacy",
      version: options.version ?? 2,
    });
    await writeFile(manifestPath, `${JSON.stringify(manifest)}\n`);
  }
  return { archivePath, manifestPath };
}

afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

describe("backup endpoint authorization", () => {
  it("fails closed when the token is missing or does not match", () => {
    const token = "a".repeat(32);
    expect(isBackupJobTokenConfigured(undefined)).toBe(false);
    expect(isBackupJobTokenConfigured("short")).toBe(false);
    expect(isBackupJobTokenConfigured(token)).toBe(true);
    expect(isBackupJobAuthorized(null, token)).toBe(false);
    expect(isBackupJobAuthorized(`Bearer ${"b".repeat(32)}`, token)).toBe(false);
    expect(isBackupJobAuthorized(`Bearer ${token}`, token)).toBe(true);
  });
});

describe("backup endpoint configuration", () => {
  it("requires a 32-byte integrity secret", async () => {
    await expect(
      createBackupArchive({
        databaseUrl: "file:unused.sqlite",
        integritySecret: "too-short",
      }),
    ).rejects.toThrow("BACKUP_INTEGRITY_SECRET must be at least 32 bytes.");
  });

  it.each([
    "https://s3.example.com",
    "http://localhost:9000",
    "http://127.0.0.1:9000",
    "http://[::1]:9000",
  ])("accepts secure or loopback S3 endpoints: %s", (endpoint) => {
    expect(validateBackupS3Endpoint(endpoint)).toBe(endpoint);
  });

  it.each([
    "http://s3.example.com",
    "ftp://s3.example.com",
    "https://user:pass@s3.example.com",
  ])("rejects insecure S3 endpoints: %s", (endpoint) => {
    expect(() => validateBackupS3Endpoint(endpoint)).toThrow();
  });
});

describe("SQLite backup archive", () => {
  it("creates an extractable database and verifies archive, database, and uploads", async () => {
    const root = await createTestDirectory();
    const databasePath = path.join(root, "source.sqlite");
    const databaseUrl = `file:${databasePath.replace(/\\/g, "/")}`;
    await createSqliteDatabase(databasePath);
    const sourceUploads = path.join(root, "source-uploads");
    await mkdir(sourceUploads);
    await writeFile(path.join(sourceUploads, "fixture.jpg"), "staging-image");

    const archive = await createBackupArchive({
      databaseUrl,
      uploadsPath: sourceUploads,
      integritySecret: testIntegritySecret,
    });
    try {
      const signedManifest = JSON.parse(await readFile(archive.manifestPath, "utf8"));
      const manifest = verifyBackupManifest(signedManifest, testIntegritySecret);
      expect(() =>
        verifyBackupManifest(
          { ...signedManifest, signature: "0".repeat(64) },
          testIntegritySecret,
        ),
      ).toThrow("Backup integrity manifest authentication failed.");

      const restoreDirectory = path.join(root, "restored");
      const restoreResult = runRestore(archive.archivePath, restoreDirectory, {
        secret: testIntegritySecret,
      });
      expect(restoreResult.status, restoreResult.stderr).toBe(0);
      const restoredDatabase = new PrismaClient({
        datasources: {
          db: {
            url: `file:${path.join(restoreDirectory, "database.sqlite").replace(/\\/g, "/")}`,
          },
        },
      });
      try {
        await expect(restoredDatabase.$queryRaw`SELECT 1`).resolves.toHaveLength(1);
      } finally {
        await restoredDatabase.$disconnect();
      }
      await expect(
        readFile(path.join(restoreDirectory, "uploads", "fixture.jpg"), "utf8"),
      ).resolves.toBe("staging-image");

      const verificationDirectory = path.join(root, "verification");
      await mkdir(verificationDirectory);
      await tar.extract({ file: archive.archivePath, cwd: verificationDirectory });
      const verificationDatabase = path.join(verificationDirectory, "database.sqlite");
      const verificationUploads = path.join(verificationDirectory, "uploads");
      await expect(
        verifyRestoredBackupFiles(verificationDatabase, verificationUploads, manifest),
      ).resolves.toBeUndefined();
      await writeFile(path.join(verificationUploads, "fixture.jpg"), "tampered-image");
      await expect(
        verifyRestoredBackupFiles(verificationDatabase, verificationUploads, manifest),
      ).rejects.toThrow("Restored upload SHA-256 verification failed: uploads/fixture.jpg");
      await writeFile(path.join(verificationUploads, "fixture.jpg"), "staging-image");
      await appendFile(verificationDatabase, "tampered");
      await expect(
        verifyRestoredBackupFiles(verificationDatabase, verificationUploads, manifest),
      ).rejects.toThrow("Restored database SHA-256 verification failed.");

      await appendFile(archive.archivePath, "tampered");
      const tamperedTarget = path.join(root, "tampered-restore");
      const tamperedResult = runRestore(archive.archivePath, tamperedTarget, {
        secret: testIntegritySecret,
      });
      expect(tamperedResult.status).not.toBe(0);
      expect(tamperedResult.stderr).toContain("Backup archive SHA-256 verification failed.");
      expect(await pathExists(tamperedTarget)).toBe(false);
    } finally {
      await archive.cleanup();
    }
  });
});

describe("atomic backup recovery and compatibility", () => {
  it("restores a valid v2 backup and a signed v1 manifest", async () => {
    const root = await createTestDirectory();
    const backup = await createSyntheticBackup(root);
    const target = path.join(root, "restore-v2");
    const result = runRestore(backup.archivePath, target, { secret: testIntegritySecret });
    expect(result.status, result.stderr).toBe(0);
    await expect(readFile(path.join(target, "uploads", "fixture.jpg"), "utf8")).resolves.toBe(
      "synthetic-image",
    );

    const legacy = await createSyntheticBackup(root, { version: 1 });
    const legacyTarget = path.join(root, "restore-v1");
    const legacyResult = runRestore(legacy.archivePath, legacyTarget, {
      secret: testIntegritySecret,
    });
    expect(legacyResult.status, legacyResult.stderr).toBe(0);
  });

  it("uses the active key for new backups and retains historical keys for restore", async () => {
    const root = await createTestDirectory();
    const databasePath = path.join(root, "source.sqlite");
    await createSqliteDatabase(databasePath);
    const uploadsPath = path.join(root, "uploads");
    await mkdir(uploadsPath);
    await writeFile(path.join(uploadsPath, "fixture.jpg"), "synthetic-image");

    const keys = {
      legacy: testIntegritySecret,
      current: "phase-four-current-key-for-rotation-test",
    };
    vi.stubEnv("BACKUP_INTEGRITY_KEYS", JSON.stringify(keys));
    vi.stubEnv("BACKUP_INTEGRITY_ACTIVE_KEY_ID", "current");
    vi.stubEnv("BACKUP_INTEGRITY_SECRET", "");
    expect(getActiveBackupIntegrityKey()).toEqual({ keyId: "current", secret: keys.current });

    const archive = await createBackupArchive({
      databaseUrl: `file:${databasePath.replace(/\\/g, "/")}`,
      uploadsPath,
    });
    try {
      const manifest = JSON.parse(await readFile(archive.manifestPath, "utf8"));
      expect(manifest.keyId).toBe("current");
      const target = path.join(root, "restore-current");
      const result = runRestore(archive.archivePath, target, { keys, activeKeyId: "current" });
      expect(result.status, result.stderr).toBe(0);
    } finally {
      await archive.cleanup();
    }

    const historicalRoot = path.join(root, "historical-key");
    await mkdir(historicalRoot);
    const historicalKey = "phase-four-retained-historical-key-123456";
    const historicalBackup = await createSyntheticBackup(historicalRoot, {
      keyId: "retained-2025",
      secret: historicalKey,
    });
    const historicalResult = runRestore(
      historicalBackup.archivePath,
      path.join(historicalRoot, "restore"),
      {
        keys: { "retained-2025": historicalKey, current: keys.current },
        activeKeyId: "current",
      },
    );
    expect(historicalResult.status, historicalResult.stderr).toBe(0);
  });

  it("rejects backups when their historical key is missing or incorrect", async () => {
    const root = await createTestDirectory();
    const backup = await createSyntheticBackup(root, {
      keyId: "retired-2025",
      secret: "phase-four-retired-historical-key-123456",
    });
    const missingTarget = path.join(root, "restore-missing-key");
    const missingResult = runRestore(backup.archivePath, missingTarget, {
      keys: { current: "phase-four-current-key-for-rotation-test" },
      activeKeyId: "current",
    });
    expect(missingResult.status).not.toBe(0);
    expect(missingResult.stderr).toContain(
      'Missing historical integrity key "retired-2025"',
    );
    expect(await pathExists(missingTarget)).toBe(false);

    const incorrectResult = runRestore(backup.archivePath, path.join(root, "restore-wrong-key"), {
      keys: { "retired-2025": "phase-four-incorrect-key-for-restore-test" },
    });
    expect(incorrectResult.status).not.toBe(0);
    expect(incorrectResult.stderr).toContain("Backup integrity manifest authentication failed.");
  });

  it("requires explicit opt-in for unsigned legacy archives and labels them unauthenticated", async () => {
    const root = await createTestDirectory();
    const backup = await createSyntheticBackup(root, { signed: false });
    const defaultTarget = path.join(root, "restore-default");
    const defaultResult = runRestore(backup.archivePath, defaultTarget);
    expect(defaultResult.status).not.toBe(0);
    expect(defaultResult.stderr).toContain("unsigned legacy backups require --allow-legacy-unsigned");
    expect(await pathExists(defaultTarget)).toBe(false);

    const explicitTarget = path.join(root, "restore-explicit");
    const explicitResult = runRestore(backup.archivePath, explicitTarget, {
      allowLegacyUnsigned: true,
    });
    expect(explicitResult.status, explicitResult.stderr).toBe(0);
    expect(explicitResult.stdout).toContain("without cryptographic authentication");
  });

  it.each([
    ["invalid SQLite database", { validDatabase: false, includeUpload: true }],
    ["missing required upload", { validDatabase: true, includeUpload: false }],
  ])("fails safely for %s and removes staging output", async (_label, options) => {
    const root = await createTestDirectory();
    let expectedUploadsPath: string | undefined;
    if (options.includeUpload === false) {
      expectedUploadsPath = path.join(root, "expected-uploads");
      await mkdir(expectedUploadsPath);
      await writeFile(path.join(expectedUploadsPath, "fixture.jpg"), "expected-image");
    }
    const backup = await createSyntheticBackup(root, { ...options, expectedUploadsPath });
    const target = path.join(root, "restore-failed");
    const result = runRestore(backup.archivePath, target, { secret: testIntegritySecret });

    expect(result.status).not.toBe(0);
    expect(await pathExists(target)).toBe(false);
    const entries = await readdir(root);
    expect(entries.some((entry) => entry.startsWith(".restore-failed.restore-"))).toBe(false);
  });

  it("rejects invalid HMACs, missing manifests, and modified archives before commit", async () => {
    const root = await createTestDirectory();
    const backup = await createSyntheticBackup(root);
    const signedManifest = JSON.parse(await readFile(backup.manifestPath, "utf8"));
    signedManifest.signature = `${signedManifest.signature[0] === "0" ? "1" : "0"}${signedManifest.signature.slice(1)}`;

    const invalidHmacPath = path.join(root, "invalid-hmac.tar.gz");
    await writeFile(invalidHmacPath, await readFile(backup.archivePath));
    await writeFile(`${invalidHmacPath}.manifest.json`, JSON.stringify(signedManifest));
    const invalidTarget = path.join(root, "restore-invalid-hmac");
    const invalidHmac = runRestore(invalidHmacPath, invalidTarget, {
      secret: testIntegritySecret,
    });
    expect(invalidHmac.status).not.toBe(0);
    expect(invalidHmac.stderr).toContain("Backup integrity manifest authentication failed.");
    expect(await pathExists(invalidTarget)).toBe(false);

    const missingManifestPath = path.join(root, "missing-manifest.tar.gz");
    await writeFile(missingManifestPath, await readFile(backup.archivePath));
    const missingTarget = path.join(root, "restore-missing-manifest");
    const missingManifest = runRestore(missingManifestPath, missingTarget, {
      secret: testIntegritySecret,
    });
    expect(missingManifest.status).not.toBe(0);
    expect(missingManifest.stderr).toContain("unsigned legacy backups require --allow-legacy-unsigned");
    expect(await pathExists(missingTarget)).toBe(false);

    const modifiedPath = path.join(root, "modified.tar.gz");
    await writeFile(modifiedPath, await readFile(backup.archivePath));
    await writeFile(`${modifiedPath}.manifest.json`, await readFile(backup.manifestPath));
    await appendFile(modifiedPath, "modified");
    const modifiedTarget = path.join(root, "restore-modified");
    const modified = runRestore(modifiedPath, modifiedTarget, {
      secret: testIntegritySecret,
    });
    expect(modified.status).not.toBe(0);
    expect(modified.stderr).toContain("Backup archive SHA-256 verification failed.");
    expect(await pathExists(modifiedTarget)).toBe(false);
  });

  it("preserves existing destination data and never overwrites it", async () => {
    const root = await createTestDirectory();
    const backup = await createSyntheticBackup(root);
    const target = path.join(root, "existing-destination");
    await mkdir(target);
    const sentinel = path.join(target, "keep.txt");
    await writeFile(sentinel, "preserve");

    const result = runRestore(backup.archivePath, target, { secret: testIntegritySecret });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("RESTORE_DIR must not already exist");
    await expect(readFile(sentinel, "utf8")).resolves.toBe("preserve");
  });
});
