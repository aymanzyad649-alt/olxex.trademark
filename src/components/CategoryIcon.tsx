// أيقونات التصنيفات على شكل SVG خطوط بسيطة (زي ستايل OLX) بدل الإيموجي.
type Props = {
  slug: string;
  className?: string;
};

export default function CategoryIcon({ slug, className = "h-6 w-6" }: Props) {
  // إعدادات موحّدة لكل الأيقونات عشان تبان من نفس العائلة.
  const svgProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (slug) {
    // سيارات
    case "cars":
      return (
        <svg {...svgProps}>
          <path d="M6.2 16.5 5 11.8 7.2 7.5h9.6L19 11.8l-1.2 4.7" />
          <path d="M4.5 16.5h15" />
          <path d="M5.5 12h13" />
          <circle cx="7.8" cy="16.8" r="1.7" />
          <circle cx="16.2" cy="16.8" r="1.7" />
        </svg>
      );

    // عقارات
    case "real-estate":
      return (
        <svg {...svgProps}>
          <path d="M4 20V10l8-6 8 6v10" />
          <path d="M3.5 20h17" />
          <path d="M10 20v-5h4v5" />
        </svg>
      );

    // موبايلات وتابلت
    case "mobiles":
      return (
        <svg {...svgProps}>
          <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
          <path d="M10.5 18.5h3" />
        </svg>
      );

    // إلكترونيات
    case "electronics":
      return (
        <svg {...svgProps}>
          <rect x="4" y="4.5" width="16" height="11" rx="1.5" />
          <path d="M2.5 19.5h19" />
        </svg>
      );

    // أثاث وديكور
    case "furniture":
      return (
        <svg {...svgProps}>
          <path d="M4.5 12V9a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3" />
          <path d="M3 12.5a1.5 1.5 0 0 0-1.5 1.5V19h21v-5a1.5 1.5 0 0 0-1.5-1.5" />
          <path d="M5 19v2M19 19v2" />
        </svg>
      );

    // أزياء وموضة
    case "fashion":
      return (
        <svg {...svgProps}>
          <path d="M8 4l4 2 4-2 3.5 3.5L17 10v10H7V10L4.5 7.5z" />
        </svg>
      );

    // أجهزة منزلية
    case "appliances":
      return (
        <svg {...svgProps}>
          <rect x="4.5" y="2.5" width="15" height="19" rx="2" />
          <circle cx="12" cy="13.5" r="4" />
          <path d="M8.5 6.5h.01M11.5 6.5h.01" />
        </svg>
      );

    // رياضة وهوايات
    case "sports":
      return (
        <svg {...svgProps}>
          <path d="M6.5 7v10M3.5 9v6M17.5 7v10M20.5 9v6M6.5 12h11" />
        </svg>
      );

    // وظائف
    case "jobs":
      return (
        <svg {...svgProps}>
          <rect x="3" y="7" width="18" height="12" rx="2" />
          <path d="M8.5 7V5A1.5 1.5 0 0 1 10 3.5h4A1.5 1.5 0 0 1 15.5 5v2" />
          <path d="M3 12h18" />
        </svg>
      );

    // خدمات
    case "services":
      return (
        <svg {...svgProps}>
          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />
        </svg>
      );

    // حيوانات
    case "animals":
      return (
        <svg {...svgProps}>
          <circle cx="7" cy="8" r="1.8" />
          <circle cx="12" cy="6.5" r="1.8" />
          <circle cx="17" cy="8" r="1.8" />
          <path d="M8.5 16.5c0-1.7 1.6-3 3.5-3s3.5 1.3 3.5 3-1.6 2.5-3.5 2.5-3.5-.8-3.5-2.5z" />
        </svg>
      );

    // مستلزمات أطفال
    case "kids":
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 10h.01M15 10h.01" />
          <path d="M9 15a4 4 0 0 0 6 0" />
        </svg>
      );

    // أي تصنيف جديد منعرفهوش
    default:
      return (
        <svg {...svgProps}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M4 9h16M9 4v16" />
        </svg>
      );
  }
}
