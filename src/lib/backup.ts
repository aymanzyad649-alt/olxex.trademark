import { randomUUID } from "node:crypto";
import { createReadStream, type Dirent } from "node:fs";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import * as tar from "tar";
// uploadDirectory import removed — ad images now stored in S3 (see src/lib/uploads.ts).
import {
  createBackupManifest,
  getActiveBackupIntegrityKey,
  validateBackupIntegritySecret,
  validateBackupS3Endpoint,
} from "../../scripts/backup-integrity.mjs";

type BackupArchive = {
  archivePath: string;
  manifestPath: string;
  cleanup: () => Promise<void>;
};

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

async function copyUploads(source: string, destination: string): Promise<void> {
  let entries: Dirent[];
  try {
    entries = await readdir(source, { withFileTypes: true });
  } catch (error) {
    if (isMissingFile(error)) return;
    throw error;
  }

  await mkdir(destination, { recursive: true });
  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isFile()) {
      await copyFile(sourcePath, destinationPath);
    } else if (entry.isDirectory()) {
      await copyUploads(sourcePath, destinationPath);
    } else {
      throw new Error(`Unsupported filesystem entry in uploads: ${entry.name}`);
    }
  }
}

export async function createBackupArchive(options: {
  databaseUrl?: string;
  uploadsPath?: string;
  integritySecret?: string;
  integrityKeyId?: string;
} = {}): Promise<BackupArchive> {
  const databaseUrl = options.databaseUrl ?? process.env.DATABASE_URL;
  if (!databaseUrl?.startsWith("file:")) {
    throw new Error("Database backups currently require a SQLite DATABASE_URL.");
  }
  const integrityKey = options.integritySecret
    ? {
        keyId: options.integrityKeyId ?? "legacy",
        secret: validateBackupIntegritySecret(options.integritySecret),
      }
    : getActiveBackupIntegrityKey();
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.UPLOADS_DIR &&
    !process.env.RAILWAY_VOLUME_MOUNT_PATH
  ) {
    throw new Error("Production image storage must use a persistent volume before backups run.");
  }

  const temporaryDirectory = await mkdtemp(path.join(tmpdir(), "olxex-backup-"));
  const cleanup = async () => rm(temporaryDirectory, { recursive: true, force: true });

  try {
    const sourceUploads = options.uploadsPath ?? (process.env.UPLOADS_DIR ?? "./data/uploads");
    if (process.env.NODE_ENV === "production") {
      await mkdir(sourceUploads, { recursive: true });
      const sourceStats = await stat(/*turbopackIgnore: true*/ sourceUploads);
      if (!sourceStats.isDirectory()) {
        throw new Error("Production image storage must be an accessible directory.");
      }
    }

    const stageDirectory = path.join(temporaryDirectory, "stage");
    const snapshotPath = path.join(stageDirectory, "database.sqlite");
    const archivePath = path.join(temporaryDirectory, "olxex-backup.tar.gz");
    const manifestPath = `${archivePath}.manifest.json`;
    const stagedUploads = path.join(stageDirectory, "uploads");

    await mkdir(stagedUploads, { recursive: true });
    const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    try {
      const escapedPath = snapshotPath.replace(/'/g, "''");
      await prisma.$executeRawUnsafe(`VACUUM INTO '${escapedPath}'`);
    } finally {
      await prisma.$disconnect();
    }

    await copyUploads(sourceUploads, stagedUploads);

    await tar.create(
      { file: archivePath, cwd: stageDirectory, gzip: true, portable: true },
      ["database.sqlite", "uploads"],
    );

    const manifest = await createBackupManifest({
      archivePath,
      databasePath: snapshotPath,
      uploadsPath: stagedUploads,
      ...integrityKey,
    });
    await writeFile(manifestPath, `${JSON.stringify(manifest)}\n`, { flag: "wx" });

    return { archivePath, manifestPath, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required backup environment variable: ${name}`);
  return value;
}

export async function createAndUploadBackup(): Promise<{ key: string }> {
  const localBackupDirectory = process.env.BACKUP_LOCAL_DIR;
  if (localBackupDirectory) {
    const archive = await createBackupArchive();
    try {
      await mkdir(localBackupDirectory, { recursive: true });
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const key = `daily/${timestamp}-${randomUUID()}`;
      const archiveDestination = path.join(localBackupDirectory, `${key}.tar.gz`);
      const manifestDestination = path.join(localBackupDirectory, `${key}.tar.gz.manifest.json`);
      await mkdir(path.dirname(archiveDestination), { recursive: true });
      await copyFile(archive.archivePath, archiveDestination);
      await copyFile(archive.manifestPath, manifestDestination);
      return { key };
    } finally {
      await archive.cleanup();
    }
  }

  const bucket = requiredEnvironmentValue("BACKUP_S3_BUCKET");
  const region = requiredEnvironmentValue("BACKUP_S3_REGION");
  const accessKeyId = requiredEnvironmentValue("BACKUP_S3_ACCESS_KEY_ID");
  const secretAccessKey = requiredEnvironmentValue("BACKUP_S3_SECRET_ACCESS_KEY");
  const endpoint = validateBackupS3Endpoint(process.env.BACKUP_S3_ENDPOINT);
  const archive = await createBackupArchive();
  let client: S3Client | undefined;

  try {
    client = new S3Client({
      region,
      ...(endpoint && { endpoint, forcePathStyle: true }),
      credentials: { accessKeyId, secretAccessKey },
    });
    const archiveStats = await stat(/*turbopackIgnore: true*/ archive.archivePath);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const key = `olxex/daily/${timestamp}-${randomUUID()}.tar.gz`;
    const upload = new Upload({
      client,
      params: {
        Bucket: bucket,
        Key: key,
        Body: createReadStream(/*turbopackIgnore: true*/ archive.archivePath),
        ContentLength: archiveStats.size,
        ContentType: "application/gzip",
      },
      queueSize: 2,
      partSize: 5 * 1024 * 1024,
      leavePartsOnError: false,
    });

    await upload.done();

    const manifestStats = await stat(/*turbopackIgnore: true*/ archive.manifestPath);
    const manifestUpload = new Upload({
      client,
      params: {
        Bucket: bucket,
        Key: `${key}.manifest.json`,
        Body: createReadStream(/*turbopackIgnore: true*/ archive.manifestPath),
        ContentLength: manifestStats.size,
        ContentType: "application/json",
      },
      queueSize: 1,
      partSize: 5 * 1024 * 1024,
      leavePartsOnError: false,
    });
    await manifestUpload.done();
    return { key };
  } finally {
    client?.destroy();
    await archive.cleanup();
  }
}
