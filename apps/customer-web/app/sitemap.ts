import type { MetadataRoute } from "next";
import { services } from "@/lib/seed-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const updated = new Date();
  return [
    { url: base, lastModified: updated, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/services`, lastModified: updated, changeFrequency: "weekly", priority: 0.9 },
    ...services.flatMap((service) => [
      { url: `${base}/services/${service.slug}`, lastModified: updated, changeFrequency: "weekly" as const, priority: 0.8 },
      { url: `${base}/mysuru/${service.slug}`, lastModified: updated, changeFrequency: "weekly" as const, priority: 0.75 }
    ]),
    { url: `${base}/privacy`, lastModified: updated, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, lastModified: updated, changeFrequency: "yearly", priority: 0.2 }
  ];
}
