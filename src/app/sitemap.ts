import type { MetadataRoute } from "next";
import { UI_V2 } from "@/config/flags";
import { SITE } from "@/config/site";

/** Faqat mavjud sahifalar. Auth sahifalari indekslanmaydi. */
export default function sitemap(): MetadataRoute.Sitemap {
  const home = { url: SITE.url, changeFrequency: "weekly" as const, priority: 1 };
  if (!UI_V2) return [home];
  // Mehmon sahifalari (Qism 7.6). Grammatika hozircha login ortida — sitemap'ga kirmaydi.
  return [
    home,
    { url: `${SITE.url}/daraja-testi`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.url}/kurslar`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE.url}/haqida`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.url}/reyting`, changeFrequency: "daily", priority: 0.4 },
  ];
}
