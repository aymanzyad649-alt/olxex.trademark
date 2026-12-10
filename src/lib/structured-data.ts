import { absoluteUrl, siteDescription, siteName, siteUrl } from "@/lib/seo";

type JsonLdObject = Record<string, unknown>;

// بيانات الموقع ككل: المؤسسة + الموقع + مربع البحث الداخلي.
// جوجل بيستخدمها عشان يعرف اسم الموقع واسم الناشر ويطلع مربع بحث
// تحت نتيجة الموقع في البحث.
export function siteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: siteName,
        url: siteUrl,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        description: siteDescription,
        inLanguage: "ar-EG",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/ads?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

// بيانات إعلان واحد: مسار التنقل + المنتج والسعر.
// السعر صفر معناه "على السؤال" في الواجهة، فبنستبعد العرض في الحالة دي
// بدل ما نبعت لجوجل سعر 0 مش حقيقي.
export function adJsonLd(input: {
  id: string;
  title: string;
  description: string;
  price: number;
  city: string;
  images: string[];
  categoryName: string;
  sellerName: string;
}): JsonLdObject[] {
  const url = `${siteUrl}/ads/${input.id}`;
  const images = input.images.map(absoluteUrl);

  const breadcrumb: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "كل الإعلانات", item: `${siteUrl}/ads` },
      { "@type": "ListItem", position: 3, name: input.title, item: url },
    ],
  };

  const product: JsonLdObject = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: input.title,
    description: input.description.slice(0, 300),
    url,
    category: input.categoryName,
    ...(images.length ? { image: images } : {}),
    ...(input.city ? { areaServed: input.city } : {}),
    ...(input.price > 0
      ? {
          offers: {
            "@type": "Offer",
            price: input.price,
            priceCurrency: "EGP",
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/UsedCondition",
            url,
            seller: { "@type": "Person", name: input.sellerName },
          },
        }
      : {}),
  };

  return [breadcrumb, product];
}
