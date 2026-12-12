import { PrismaClient } from "@prisma/client";
import { ads } from "./seed.mjs";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.log("Skipping demo listing updates in production.");
    return;
  }

  const [demoUser, saraUser] = await Promise.all([
    prisma.user.findUnique({ where: { email: "demo@nolx.local" } }),
    prisma.user.findUnique({ where: { email: "sara@nolx.local" } }),
  ]);

  if (!demoUser || !saraUser) {
    console.log("Demo accounts not found; skipping demo listing updates.");
    return;
  }

  await Promise.all([
    prisma.user.update({
      where: { id: demoUser.id },
      data: { name: "أحمد المصري", city: "القاهرة", phone: "01010000001" },
    }),
    prisma.user.update({
      where: { id: saraUser.id },
      data: { name: "سارة محمد", city: "الإسكندرية", phone: "01010000002" },
    }),
  ]);

  const categories = await prisma.category.findMany();
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  let updated = 0;

  for (const listing of ads) {
    const ownerId = listing.seller === "sara" ? saraUser.id : demoUser.id;
    const existing = await prisma.ad.findFirst({
      where: {
        userId: ownerId,
        title: listing.title,
        images: { contains: "picsum.photos" },
      },
    });
    const category = categoryBySlug.get(listing.categorySlug);

    if (!existing || !category) continue;

    await prisma.ad.update({
      where: { id: existing.id },
      data: {
        title: listing.title,
        description: listing.description,
        price: listing.price,
        city: listing.city,
        images: JSON.stringify(listing.images),
        categoryId: category.id,
      },
    });
    updated += 1;
  }

  console.log(`Updated ${updated} legacy demo listings; user listings were not modified.`);
}

main()
  .catch((error) => {
    console.error("Demo listing update failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
