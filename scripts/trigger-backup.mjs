const backupUrl = process.env.BACKUP_URL;
const token = process.env.BACKUP_JOB_TOKEN;

if (!backupUrl || !token || token.length < 32) {
  throw new Error("Set BACKUP_URL and a BACKUP_JOB_TOKEN of at least 32 characters.");
}

const url = new URL(backupUrl);
const localStagingUrl = url.protocol === "http:" && url.hostname === "127.0.0.1";
if (url.protocol !== "https:" && !localStagingUrl) {
  throw new Error("BACKUP_URL must use HTTPS, except for a 127.0.0.1 staging URL.");
}

const response = await fetch(url, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}` },
});

if (!response.ok) {
  throw new Error(`Backup endpoint returned HTTP ${response.status}.`);
}

console.log("Backup job completed.");
