export type StaticCategory = {
  id: string;
  name: string;
  slug: string;
  icon: string;
};

export type StaticSeller = {
  name: string;
  city: string;
  phone: null;
  createdAt: Date;
};

export type StaticAd = {
  id: string;
  title: string;
  description: string;
  price: number;
  city: string;
  images: string;
  createdAt: Date;
  category: StaticCategory;
  seller: StaticSeller;
};

export const categories: StaticCategory[] = [
  { id: "cars", name: "سيارات", slug: "cars", icon: "🚗" },
  { id: "real-estate", name: "عقارات", slug: "real-estate", icon: "🏠" },
  { id: "mobiles", name: "موبايلات وتابلت", slug: "mobiles", icon: "📱" },
  { id: "electronics", name: "إلكترونيات", slug: "electronics", icon: "💻" },
  { id: "furniture", name: "أثاث وديكور", slug: "furniture", icon: "🛋️" },
  { id: "fashion", name: "أزياء وموضة", slug: "fashion", icon: "👕" },
  { id: "appliances", name: "أجهزة منزلية", slug: "appliances", icon: "🔌" },
  { id: "sports", name: "رياضة وهوايات", slug: "sports", icon: "⚽" },
  { id: "jobs", name: "وظائف", slug: "jobs", icon: "💼" },
  { id: "services", name: "خدمات", slug: "services", icon: "🛠️" },
  { id: "animals", name: "حيوانات", slug: "animals", icon: "🐶" },
  { id: "kids", name: "مستلزمات أطفال", slug: "kids", icon: "🧸" },
];

const demoSeller: StaticSeller = {
  name: "أحمد المصري",
  city: "الرياض",
  phone: null,
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
};

const saraSeller: StaticSeller = {
  name: "سارة الحربي",
  city: "جدة",
  phone: null,
  createdAt: new Date("2025-03-01T00:00:00.000Z"),
};

const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));

const adSeed = [
  {
    id: "iphone-15-pro",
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
    id: "toyota-camry-2021",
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
    id: "furnished-apartment",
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
    id: "dell-xps-13",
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
    id: "leather-sofa-set",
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
    id: "apple-watch-series-9",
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
    id: "playstation-5",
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
    id: "mountain-bike",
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
    id: "lg-washing-machine",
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
    id: "logo-design-service",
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
    id: "winter-jacket",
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
    id: "folding-stroller",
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

export const ads: StaticAd[] = adSeed.map((ad) => {
  const category = categoryBySlug.get(ad.categorySlug);
  if (!category) throw new Error(`Unknown static ad category: ${ad.categorySlug}`);

  return {
    id: ad.id,
    title: ad.title,
    description: ad.description,
    price: ad.price,
    city: ad.city,
    images: JSON.stringify(ad.images),
    createdAt: new Date(Date.now() - ad.daysAgo * 24 * 60 * 60 * 1000),
    category,
    seller: ad.seller === "sara" ? saraSeller : demoSeller,
  };
});

export function getAd(id: string): StaticAd | undefined {
  return ads.find((ad) => ad.id === id);
}
