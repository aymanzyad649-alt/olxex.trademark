// سكريبت زرع بيانات تجريبية (Seed).
// بيتشغّل بالأمر: npm run db:seed
// وظيفته: يحط التصنيفات + حسابين تجريبيين + مجموعة إعلانات، عشان الموقع
// ميبقاش فاضي أول ما تشغّله.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { pathToFileURL } from "node:url";

const prisma = new PrismaClient();

// التصنيفات الأساسية. الـ slug هو اللي بيستخدم في فلتر البحث.
export const categories = [
  { name: "سيارات", slug: "cars", icon: "🚗" },
  { name: "عقارات", slug: "real-estate", icon: "🏠" },
  { name: "موبايلات وتابلت", slug: "mobiles", icon: "📱" },
  { name: "إلكترونيات", slug: "electronics", icon: "💻" },
  { name: "أثاث وديكور", slug: "furniture", icon: "🛋️" },
  { name: "أزياء وموضة", slug: "fashion", icon: "👕" },
  { name: "أجهزة منزلية", slug: "appliances", icon: "🔌" },
  { name: "رياضة وهوايات", slug: "sports", icon: "⚽" },
  { name: "وظائف", slug: "jobs", icon: "💼" },
  { name: "خدمات", slug: "services", icon: "🛠️" },
  { name: "حيوانات", slug: "animals", icon: "🐶" },
  { name: "مستلزمات أطفال", slug: "kids", icon: "🧸" },
];

// الإعلانات التجريبية. أي إعلان بنحدد تصنيفه بالـ slug ورقم صاحبه.
export const ads = [
  {
    title: "آيفون 15 برو - 256 جيجا - حالة ممتازة",
    description:
      "آيفون 15 برو لون تيتانيوم، 256 جيجا، البطارية 92%، معاه العلبة والشاحن الأصلي. الجهاز بحالة ممتازة والمعاينة متاحة في القاهرة.",
    price: 40000,
    city: "القاهرة",
    categorySlug: "mobiles",
    seller: "demo",
    daysAgo: 0,
    images: ["/images/listings/iphone-15-pro.jpg"],
  },
  {
    title: "تويوتا كامري 2021 فل كامل",
    description:
      "كامري 2021 ماشية 68 ألف كم، صيانة دورية، فتحة سقف، شاشة وكاميرا خلفية. العربية بحالة ممتازة والفحص متاح في الإسكندرية.",
    price: 1650000,
    city: "الإسكندرية",
    categorySlug: "cars",
    seller: "sara",
    daysAgo: 1,
    images: ["/images/listings/toyota-camry-2021.jpg"],
  },
  {
    title: "شقة مفروشة للإيجار الشهري",
    description:
      "شقة غرفتين وصالة مفروشة بالكامل، قريبة من الخدمات والمواصلات. الإيجار الشهري 18 ألف جنيه، والمعاينة في القاهرة.",
    price: 18000,
    city: "القاهرة",
    categorySlug: "real-estate",
    seller: "demo",
    daysAgo: 2,
    images: ["/images/listings/apartment.jpg"],
  },
  {
    title: "لابتوب Dell XPS 13 - i7 الجيل 12",
    description:
      "لابتوب خفيف مناسب للشغل والدراسة، معالج i7 ورام 16 جيجا وSSD بسعة 512 جيجا. البطارية حالتها جيدة ومعاه الشاحن الأصلي.",
    price: 42000,
    city: "الجيزة",
    categorySlug: "electronics",
    seller: "sara",
    daysAgo: 3,
    images: ["/images/listings/dell-xps.jpg"],
  },
  {
    title: "طقم كنب 7 مقاعد - جلد",
    description:
      "كنبة مخملية خضراء بثلاثة مقاعد، استعمال سنة وحالتها ممتازة. البيع بسبب تغيير الأثاث، والمعاينة في الجيزة.",
    price: 28000,
    city: "الجيزة",
    categorySlug: "furniture",
    seller: "demo",
    daysAgo: 4,
    images: ["/images/listings/sofa.jpg"],
  },
  {
    title: "ساعة أبل Watch Series 9 - 45mm",
    description:
      "ساعة Apple Watch بحالة ممتازة، معها الشاحن والسوار الأصلي. شغالة بكفاءة والمعاينة في القاهرة.",
    price: 12000,
    city: "القاهرة",
    categorySlug: "electronics",
    seller: "sara",
    daysAgo: 5,
    images: ["/images/listings/apple-watch.jpg"],
  },
  {
    title: "بلايستيشن 5 مع 3 ألعاب",
    description:
      "جهاز PS5 نسخة الأقراص، بحالة ممتازة ومتاح للمعاينة في القاهرة. تواصل لمعرفة الملحقات والألعاب المتاحة.",
    price: 25000,
    city: "القاهرة",
    categorySlug: "electronics",
    seller: "demo",
    daysAgo: 6,
    images: ["/images/listings/ps5.jpg"],
  },
  {
    title: "دراجة هوائية جبلية 27 سرعة",
    description:
      "دراجة طريق بحالة جيدة ومناسبة للمشاوير اليومية. المعاينة والاستلام في الإسكندرية.",
    price: 6000,
    city: "الإسكندرية",
    categorySlug: "sports",
    seller: "sara",
    daysAgo: 7,
    images: ["/images/listings/bicycle.jpg"],
  },
  {
    title: "غسالة LG أوتوماتيك 8 كيلو",
    description:
      "غسالة أوتوماتيك بحالة جيدة وتعمل بكفاءة. البيع بسبب تغيير الأثاث، والمعاينة متاحة قبل الشراء.",
    price: 15000,
    city: "القليوبية",
    categorySlug: "appliances",
    seller: "demo",
    daysAgo: 9,
    images: ["/images/listings/washing-machine.jpg"],
  },
  {
    title: "تصميم شعار احترافي لشركتك",
    description:
      "خدمة تصميم هوية بصرية وشعار، تشمل 3 مقترحات وملفات PNG وSVG وPDF. تواصل لمعرفة تفاصيل التنفيذ.",
    price: 1500,
    city: "القاهرة",
    categorySlug: "services",
    seller: "sara",
    daysAgo: 10,
    images: ["/images/listings/graphic-design.jpg"],
  },
  {
    title: "جاكيت شتوي جديد مقاس L",
    description:
      "جاكيت جلد أسود مقاس L، بحالة ممتازة. المعاينة والاستلام في القاهرة.",
    price: 2500,
    city: "القاهرة",
    categorySlug: "fashion",
    seller: "demo",
    daysAgo: 12,
    images: ["/images/listings/leather-jacket.jpg"],
  },
  {
    title: "عربة أطفال جديدة قابلة للطي",
    description:
      "عربة أطفال خفيفة قابلة للطي وبها سلة تخزين. مستعملة بحالة جيدة، والمعاينة في القاهرة.",
    price: 5000,
    city: "القاهرة",
    categorySlug: "kids",
    seller: "sara",
    daysAgo: 14,
    images: ["/images/listings/baby-stroller.jpg"],
  },
];

async function main() {
  // 1) التصنيفات: بنستخدم upsert عشان لو موجودة نحدّثها بدل ما نكررها.
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, icon: category.icon },
      create: category,
    });
  }

  const savedCategories = await prisma.category.findMany();
  // Map عشان نوصل للتصنيف بالـ slug بسرعة.
  const categoryBySlug = new Map(savedCategories.map((category) => [category.slug, category]));

  if (process.env.NODE_ENV === "production") {
    console.log("Production seed created categories only; demo users and ads were skipped.");
    return;
  }

  // 2) حسابين تجريبيين. الباسورد واحد للاتنين: 123456
  const hashedPassword = await bcrypt.hash("123456", 10);

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@nolx.local" },
    update: {},
    create: {
      email: "demo@nolx.local",
      name: "أحمد المصري",
      password: hashedPassword,
      city: "القاهرة",
      phone: "01010000001",
    },
  });

  const saraUser = await prisma.user.upsert({
    where: { email: "sara@nolx.local" },
    update: {},
    create: {
      email: "sara@nolx.local",
      name: "سارة محمد",
      password: hashedPassword,
      city: "الإسكندرية",
      phone: "01010000002",
    },
  });

  // 3) بنمسح إعلانات الحسابين التجريبيين القديمة عشان لو شغّلنا
  // السكريبت أكتر من مرة مانعملش نسخ مكررة.
  await prisma.ad.deleteMany({
    where: { userId: { in: [demoUser.id, saraUser.id] } },
  });

  // 4) إنشاء الإعلانات.
  for (const ad of ads) {
    const category = categoryBySlug.get(ad.categorySlug);
    if (!category) {
      console.warn(`تصنيف غير موجود: ${ad.categorySlug}`);
      continue;
    }

    await prisma.ad.create({
      data: {
        title: ad.title,
        description: ad.description,
        price: ad.price,
        city: ad.city,
        images: JSON.stringify(ad.images),
        userId: ad.seller === "sara" ? saraUser.id : demoUser.id,
        categoryId: category.id,
        // بنوزّع تواريخ النشر عشان تبان واقعية (منذ يوم، منذ أسبوع...)
        createdAt: new Date(Date.now() - ad.daysAgo * 24 * 60 * 60 * 1000),
      },
    });
  }

  // 5) نحط 3 إعلانات في مفضلة الحساب التجريبي عشان صفحة المفضلة متبقاش فاضية.
  const demoAds = await prisma.ad.findMany({
    where: { userId: { in: [demoUser.id, saraUser.id] } },
    take: 3,
  });

  for (const ad of demoAds) {
    await prisma.favorite.upsert({
      where: { userId_adId: { userId: demoUser.id, adId: ad.id } },
      update: {},
      create: { userId: demoUser.id, adId: ad.id },
    });
  }

  console.log(`تم زرع ${categories.length} تصنيف و${ads.length} إعلان بنجاح.`);
  console.log("حساب تجريبي: demo@nolx.local / 123456");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .catch((error) => {
      console.error("فشل زرع البيانات:", error);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
