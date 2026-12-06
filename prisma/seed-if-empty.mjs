import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [users, categories, ads] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.ad.count(),
  ]);

  await prisma.$disconnect();

  if (users === 0 && categories === 0 && ads === 0) {
    const result = spawnSync(process.execPath, ["prisma/seed.mjs"], {
      stdio: "inherit",
      env: process.env,
    });

    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Database seed exited with status ${result.status}`);
    return;
  }

  if (categories === 0) {
    throw new Error("The database has data but no categories; refusing to seed over existing data.");
  }

  console.log("Database already initialized; skipping demo seed.");
}

main()
  .catch((error) => {
    console.error("Database initialization failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
