// سكريبت زرع بيانات تجريبية (Seed).
// بيتشغّل بالأمر: npm run db:seed
// وظيفته: يحط التصنيفات + حسابين تجريبيين + مجموعة إعلانات، عشان الموقع
// ميبقاش فاضي أول ما تشغّله.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// التصنيفات الأساسية. الـ slug هو اللي بيستخدم في فلتر البحث.
const categories = [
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
const ads = [
  {
    title: "آيفون 15 برو - 256 جيجا - حالة ممتازة",
    description:
      "آيفون 15 برو لون تيتانيوم، 256 جيجا، البطارية 92%، معاه الكرتونة والشاحن الأصلي. الجهاز مفيش فيه أي خدش ومستخدمش أكتر من 6 شهور.",
    price: 3800,
    city: "الرياض",
    categorySlug: "mobiles",
    seller: "demo",
    daysAgo: 0,
    images: [
      "https://picsum.photos/seed/iphone15/800/600",
      "https://picsum.photos/seed/iphone15b/800/600",
    ],
  },
  {
    title: "تويوتا كامري 2021 فل كامل",
    description:
      "كامري 2021 ماشية 68 ألف كم، صيانة دورية في الوكالة، فتحة سقف، شاشة، كاميرا خلفية. السيارة نظيفة جدًا والفحص متاح.",
    price: 78000,
    city: "جدة",
    categorySlug: "cars",
    seller: "sara",
    daysAgo: 1,
    images: ["https://picsum.photos/seed/camry2021/800/600"],
  },
  {
    title: "شقة مفروشة للإيجار الشهري",
    description:
      "شقة غرفتين وصالة في حي الورود، مفروشة بالكامل، قريبة من الخدمات والمواصلات. الإيجار شامل الكهرباء والمياه.",
    price: 2500,
    city: "الرياض",
    categorySlug: "real-estate",
    seller: "demo",
    daysAgo: 2,
    images: [
      "https://picsum.photos/seed/apartment1/800/600",
      "https://picsum.photos/seed/apartment2/800/600",
    ],
  },
  {
    title: "لابتوب Dell XPS 13 - i7 الجيل 12",
    description:
      "لابتوب خفيف ومناسب للشغل والدراسة، معالج i7، رام 16 جيجا، SSD 512. البطارية بتقعد حوالي 8 ساعات. معاه الشاحن الأصلي.",
    price: 3200,
    city: "الدمام",
    categorySlug: "electronics",
    seller: "sara",
    daysAgo: 3,
    images: ["https://picsum.photos/seed/dellxps/800/600"],
  },
  {
    title: "طقم كنب 7 مقاعد - جلد",
    description:
      "طقم كنب جلد لون بني، 7 مقاعد، استخدام سنة واحدة بس، حالة ممتازة. البيع بسبب النقل لبيت أصغر.",
    price: 1800,
    city: "مكة",
    categorySlug: "furniture",
    seller: "demo",
    daysAgo: 4,
    images: ["https://picsum.photos/seed/sofa7/800/600"],
  },
  {
    title: "ساعة أبل Watch Series 9 - 45mm",
    description:
      "ساعة أبل الجيل التاسع، مقاس 45، لون أسود، معاها شاحن أصلي وسوار إضافي. البطارية ممتازة ومفيش أي خدوش.",
    price: 1200,
    city: "الخبر",
    categorySlug: "electronics",
    seller: "sara",
    daysAgo: 5,
    images: ["https://picsum.photos/seed/applewatch/800/600"],
  },
  {
    title: "بلايستيشن 5 مع 3 ألعاب",
    description:
      "جهاز PS5 نسخة الديسك، معاه دراعين و3 ألعاب (FIFA و Spider-Man و God of War). الجهاز شغال تمام ومحافظ عليه.",
    price: 1900,
    city: "الرياض",
    categorySlug: "electronics",
    seller: "demo",
    daysAgo: 6,
    images: ["https://picsum.photos/seed/ps5/800/600"],
  },
  {
    title: "دراجة هوائية جبلية 27 سرعة",
    description:
      "دراجة جبلية مقاس 26، 27 سرعة، فرامل ديسك، مناسبة للطرق الوعرة. مستخدمة استخدام خفيف ومعاها طقم إصلاح.",
    price: 700,
    city: "أبها",
    categorySlug: "sports",
    seller: "sara",
    daysAgo: 7,
    images: ["https://picsum.photos/seed/bike27/800/600"],
  },
  {
    title: "غسالة LG أوتوماتيك 8 كيلو",
    description:
      "غسالة LG أوتوماتيك سعة 8 كيلو، تعمل بكفاءة عالية، سبب البيع تغيير الأثاث. متاح معاينة قبل الشراء.",
    price: 1400,
    city: "تبوك",
    categorySlug: "appliances",
    seller: "demo",
    daysAgo: 9,
    images: ["https://picsum.photos/seed/lgwasher/800/600"],
  },
  {
    title: "تصميم شعار احترافي لشركتك",
    description:
      "خدمة تصميم شعار احترافي مع 3 مقترحات وتعديلات غير محدودة. التسليم خلال 48 ساعة بصيغ PNG و SVG و PDF.",
    price: 300,
    city: "الرياض",
    categorySlug: "services",
    seller: "sara",
    daysAgo: 10,
    images: ["https://picsum.photos/seed/logodesign/800/600"],
  },
  {
    title: "جاكيت شتوي جديد مقاس L",
    description:
      "جاكيت شتوي جديد بالماركة، مقاس L، لون كحلي، لسه في الكيس. مناسب للجو البارد والرحلات.",
    price: 150,
    city: "بريدة",
    categorySlug: "fashion",
    seller: "demo",
    daysAgo: 12,
    images: ["https://picsum.photos/seed/jacketl/800/600"],
  },
  {
    title: "عربة أطفال جديدة قابلة للطي",
    description:
      "عربة أطفال خفيفة قابلة للطي، فيها سلة تخزين ومسند للرجلين. جديدة ومستخدمتش، مناسبة من عمر 6 شهور.",
    price: 450,
    city: "المدينة",
    categorySlug: "kids",
    seller: "sara",
    daysAgo: 14,
    images: ["https://picsum.photos/seed/stroller/800/600"],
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

  // 2) حسابين تجريبيين. الباسورد واحد للاتنين: 123456
  const hashedPassword = await bcrypt.hash("123456", 10);

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@olx.local" },
    update: {},
    create: {
      email: "demo@olx.local",
      name: "أحمد المصري",
      password: hashedPassword,
      city: "الرياض",
      phone: "0555000001",
    },
  });

  const saraUser = await prisma.user.upsert({
    where: { email: "sara@olx.local" },
    update: {},
    create: {
      email: "sara@olx.local",
      name: "سارة الحربي",
      password: hashedPassword,
      city: "جدة",
      phone: "0555000002",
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
  console.log("حساب تجريبي: demo@olx.local / 123456");
}

main()
  .catch((error) => {
    console.error("فشل زرع البيانات:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
