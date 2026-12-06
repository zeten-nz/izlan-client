import type { MetadataRoute } from "next";
import { SITE } from "@/config/site";

/** Faqat mavjud sahifalar. Auth sahifalari indekslanmaydi. Grammatika login ortida — sitemap'ga kirmaydi. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/daraja-testi`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE.url}/kurslar`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE.url}/haqida`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.url}/reyting`, changeFrequency: "daily", priority: 0.4 },
  ];
}
