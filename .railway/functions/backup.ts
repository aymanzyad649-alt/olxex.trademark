const backupUrl = process.env.BACKUP_URL;
const token = process.env.BACKUP_JOB_TOKEN;

if (!backupUrl || !token || token.length < 32) {
  throw new Error("BACKUP_URL and a valid BACKUP_JOB_TOKEN are required.");
}

const response = await fetch(backupUrl, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}` },
});

if (!response.ok) {
  throw new Error(`Backup endpoint returned HTTP ${response.status}.`);
}

console.log("Backup job completed.");
