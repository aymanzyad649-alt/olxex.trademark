import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { PrismaClient } from "@prisma/client";
import { createWriteStream } from "node:fs";
import {
  lstat,
  mkdtemp,
  readFile,
  rename,
  realpath,
  rm,
  stat,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import * as tar from "tar";
import {
  validateBackupS3Endpoint,
  verifyBackupArchive,
  verifyBackupManifest,
  verifyRestoredBackupFiles,
} from "./backup-integrity.mjs";

function requireEnvironmentValue(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function createS3Client() {
  const endpoint = validateBackupS3Endpoint(process.env.BACKUP_S3_ENDPOINT);
  return new S3Client({
    region: requireEnvironmentValue("BACKUP_S3_REGION"),
    ...(endpoint && { endpoint, forcePathStyle: true }),
    credentials: {
      accessKeyId: requireEnvironmentValue("BACKUP_S3_READ_ACCESS_KEY_ID"),
      secretAccessKey: requireEnvironmentValue("BACKUP_S3_READ_SECRET_ACCESS_KEY"),
    },
  });
}

function isMissingPath(error) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function isMissingS3Object(error) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error.name === "NoSuchKey" ||
      error.Code === "NoSuchKey" ||
      error.$metadata?.httpStatusCode === 404)
  );
}

async function downloadLimitedBody(body, filePath, limit) {
  let bytesWritten = 0;
  const sizeLimit = new Transform({
    transform(chunk, encoding, callback) {
      bytesWritten += chunk.length;
      if (bytesWritten > limit) {
        callback(new Error("The backup integrity manifest exceeds the 5 MiB limit."));
        return;
      }
      callback(null, chunk);
    },
  });
  await pipeline(body, sizeLimit, createWriteStream(filePath, { flags: "wx" }));
}

async function downloadBackup(source, temporaryDirectory, allowLegacyUnsigned) {
  if (!source.startsWith("s3://")) {
    const archivePath = path.resolve(source);
    return { archivePath, manifestPath: `${archivePath}.manifest.json` };
  }

  const bucket = requireEnvironmentValue("BACKUP_S3_BUCKET");
  const [sourceBucket, ...keyParts] = source.slice("s3://".length).split("/");
  const key = keyParts.join("/");
  if (sourceBucket !== bucket || !key || key.includes("..")) {
    throw new Error("The backup URI must reference the configured bucket and a valid key.");
  }

  const client = createS3Client();
  try {
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!response.Body) throw new Error("The S3 backup object had no content.");
    const archivePath = path.join(temporaryDirectory, "downloaded-backup.tar.gz");
    await pipeline(response.Body, createWriteStream(archivePath, { flags: "wx" }));

    let manifestResponse;
    try {
      manifestResponse = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: `${key}.manifest.json` }),
      );
    } catch (error) {
      if (allowLegacyUnsigned && isMissingS3Object(error)) {
        return { archivePath, manifestPath: null };
      }
      if (isMissingS3Object(error)) {
        throw new Error(
          "Backup integrity manifest is missing; unsigned legacy backups require --allow-legacy-unsigned.",
        );
      }
      throw error;
    }
    if (!manifestResponse.Body) {
      throw new Error("The S3 backup integrity manifest had no content.");
    }
    const manifestPath = path.join(temporaryDirectory, "downloaded-backup.manifest.json");
    await downloadLimitedBody(manifestResponse.Body, manifestPath, 5 * 1024 * 1024);
    return { archivePath, manifestPath };
  } finally {
    client.destroy();
  }
}

function validateArchiveEntry(entryPath, entryType) {
  let normalizedPath = entryPath.replace(/\\/g, "/");
  if (normalizedPath.startsWith("/") || /^[a-zA-Z]:/.test(normalizedPath)) {
    throw new Error(`Rejected unsafe backup entry: ${entryPath}`);
  }
  if (entryType === "Directory" && /^(?:\.\/)+$/.test(normalizedPath)) return null;
  while (normalizedPath.startsWith("./")) normalizedPath = normalizedPath.slice(2);
  normalizedPath = normalizedPath.replace(/\/+$/, "");
  if (!normalizedPath && entryType === "Directory") return null;
  const segments = normalizedPath.split("/");
  if (
    !normalizedPath ||
    segments.some((segment) => segment === "" || segment === "." || segment === "..")
  ) {
    throw new Error(`Rejected unsafe backup entry: ${entryPath}`);
  }

  const safeType = entryType === "File" || entryType === "Directory";
  const allowedPath =
    (normalizedPath === "database.sqlite" && entryType === "File") ||
    (normalizedPath === "uploads" && entryType === "Directory") ||
    (normalizedPath.startsWith("uploads/") && safeType);
  if (!allowedPath) throw new Error(`Rejected unsafe backup entry: ${entryPath}`);
  return normalizedPath;
}

async function validateArchiveStructure(archivePath, manifest) {
  const entries = new Map();
  await tar.t({
    file: archivePath,
    strict: true,
    onentry(entry) {
      const entryPath = validateArchiveEntry(entry.path, entry.type);
      if (!entryPath) return;
      if (entries.has(entryPath)) {
        throw new Error(`Duplicate backup archive entry: ${entryPath}`);
      }
      entries.set(entryPath, entry.type);
    },
  });

  if (entries.get("database.sqlite") !== "File" || entries.get("uploads") !== "Directory") {
    throw new Error("The backup archive must contain database.sqlite and an uploads directory.");
  }

  if (manifest) {
    const archiveUploads = [...entries]
      .filter(([entryPath, entryType]) => entryPath.startsWith("uploads/") && entryType === "File")
      .map(([entryPath]) => entryPath)
      .sort();
    const manifestUploads = Object.keys(manifest.uploads).sort();
    if (
      archiveUploads.length !== manifestUploads.length ||
      archiveUploads.some((entryPath, index) => entryPath !== manifestUploads[index])
    ) {
      throw new Error("Backup archive upload entries do not match the integrity manifest.");
    }
  }
}

async function restoreBackup(archivePath, manifestPath, destination, allowLegacyUnsigned) {
  const archiveStats = await stat(archivePath);
  if (!archiveStats.isFile()) throw new Error("The backup archive must be a regular file.");
  let manifest = null;
  if (manifestPath) {
    let manifestStats;
    try {
      manifestStats = await stat(manifestPath);
    } catch (error) {
      if (!isMissingPath(error)) throw error;
      if (!allowLegacyUnsigned) {
        throw new Error(
          "Backup integrity manifest is missing; unsigned legacy backups require --allow-legacy-unsigned.",
        );
      }
    }
    if (manifestStats) {
      if (!manifestStats.isFile()) {
        throw new Error("The backup integrity manifest must be a regular file.");
      }
      if (manifestStats.size > 5 * 1024 * 1024) {
        throw new Error("The backup integrity manifest exceeds the 5 MiB limit.");
      }

      let manifestContents;
      try {
        manifestContents = JSON.parse(await readFile(manifestPath, "utf8"));
      } catch {
        throw new Error("The backup integrity manifest is not valid JSON.");
      }
      manifest = verifyBackupManifest(manifestContents, process.env);
      await verifyBackupArchive(archivePath, manifest);
    }
  }
  if (!manifest && !allowLegacyUnsigned) {
    throw new Error(
      "Unsigned legacy backup rejected; pass --allow-legacy-unsigned only after verifying its provenance.",
    );
  }
  await validateArchiveStructure(archivePath, manifest);
  if (!manifest) {
    console.warn(
      "WARNING: restoring an unsigned legacy backup; archive authenticity and SHA-256 integrity are not verified.",
    );
  }

  await tar.extract({
    file: archivePath,
    cwd: destination,
    strict: true,
    filter(entryPath, entry) {
      return Boolean(validateArchiveEntry(entryPath, entry.type));
    },
  });

  const databasePath = path.join(destination, "database.sqlite");
  const uploadsPath = path.join(destination, "uploads");
  if (!(await lstat(databasePath)).isFile() || !(await lstat(uploadsPath)).isDirectory()) {
    throw new Error("The backup did not contain the expected database and uploads directory.");
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: `file:${databasePath.replace(/\\/g, "/")}` } },
  });
  try {
    if (manifest) {
      await verifyRestoredBackupFiles(databasePath, uploadsPath, manifest);
    }
    const integrity = await prisma.$queryRaw`PRAGMA integrity_check`;
    if (
      !Array.isArray(integrity) ||
      integrity.length !== 1 ||
      integrity[0]?.integrity_check !== "ok"
    ) {
      throw new Error("Restored SQLite database failed PRAGMA integrity_check.");
    }
    await prisma.$queryRaw`SELECT 1`;
  } finally {
    await prisma.$disconnect();
  }

  return { databasePath, uploadsPath, authenticated: Boolean(manifest) };
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Restoring backups is disabled in production; restore to an isolated staging directory.");
  }

  const argumentsList = process.argv.slice(2);
  const allowLegacyUnsigned = argumentsList.includes("--allow-legacy-unsigned");
  const sourceArguments = argumentsList.filter((argument) => argument !== "--allow-legacy-unsigned");
  const source = sourceArguments[0];
  const restoreDirectory = process.env.RESTORE_DIR;
  if (
    sourceArguments.length !== 1 ||
    sourceArguments.some((argument) => argument.startsWith("--")) ||
    !restoreDirectory
  ) {
    throw new Error(
      "Usage: set RESTORE_DIR to a new path outside the workspace and provide an archive or s3:// URI. Add --allow-legacy-unsigned only for a verified legacy archive.",
    );
  }

  const resolvedDestination = path.resolve(restoreDirectory);
  const workspace = await realpath(process.cwd());
  const lexicalRelativePath = path.relative(workspace, resolvedDestination);
  if (
    lexicalRelativePath === "" ||
    (!lexicalRelativePath.startsWith(`..${path.sep}`) &&
      lexicalRelativePath !== ".." &&
      !path.isAbsolute(lexicalRelativePath))
  ) {
    throw new Error("RESTORE_DIR must be outside the project workspace.");
  }

  const destinationParent = await realpath(path.dirname(resolvedDestination));
  const destination = path.join(destinationParent, path.basename(resolvedDestination));
  const actualRelativePath = path.relative(workspace, destination);
  if (
    actualRelativePath === "" ||
    (!actualRelativePath.startsWith(`..${path.sep}`) &&
      actualRelativePath !== ".." &&
      !path.isAbsolute(actualRelativePath))
  ) {
    throw new Error("RESTORE_DIR must resolve outside the project workspace.");
  }
  try {
    await lstat(destination);
    throw new Error("RESTORE_DIR must not already exist; refusing to overwrite existing data.");
  } catch (error) {
    if (!isMissingPath(error)) throw error;
  }

  const temporaryDirectory = await mkdtemp(path.join(tmpdir(), "olxex-restore-"));
  let stagingPath = null;
  try {
    const stagingDirectory = await mkdtemp(
      path.join(destinationParent, `.${path.basename(destination)}.restore-`),
    );
    stagingPath = stagingDirectory;
    const backup = await downloadBackup(source, temporaryDirectory, allowLegacyUnsigned);
    const restored = await restoreBackup(
      backup.archivePath,
      backup.manifestPath,
      stagingDirectory,
      allowLegacyUnsigned,
    );
    await rename(stagingDirectory, destination);
    stagingPath = null;
    console.log(
      restored.authenticated
        ? `Staging restore verified: ${path.join(destination, "database.sqlite")}`
        : `Legacy restore completed without cryptographic authentication: ${path.join(destination, "database.sqlite")}`,
    );
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
    if (stagingPath) await rm(stagingPath, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error("Backup restore failed:", error);
  process.exitCode = 1;
});
