import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import EditAdForm from "@/components/EditAdForm";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata({
  title: "تعديل الإعلان",
  description: "عدّل تفاصيل إعلانك على أوكليكس.",
  noIndex: true,
});

export default async function EditAdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/ads/${id}/edit`)}`);
  }

  const ad = await prisma.ad.findUnique({ where: { id } });
  if (!ad || ad.userId !== session.user.id) notFound();

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-[900px] px-5 py-8">
      <div className="border-b border-line pb-6">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">تعديل الإعلان</h1>
        <p className="mt-2 text-[12.5px] text-muted">حدّث التفاصيل، وستظل صور الإعلان الحالية كما هي.</p>
      </div>
      <div className="mt-7 rounded-3xl border border-line bg-card p-6 sm:p-8">
        <EditAdForm
          ad={{
            id: ad.id,
            title: ad.title,
            description: ad.description,
            price: ad.price,
            city: ad.city,
            categoryId: ad.categoryId,
          }}
          categories={categories}
        />
      </div>
    </div>
  );
}
