import type { MetadataRoute } from "next";
import { SEED_DIVISIONS, SEED_PRODUCTS } from "@/lib/domain/seed-catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://foundry-press-w2p.vercel.app"
  ).replace(/\/$/, "");

  const divisionRoutes: MetadataRoute.Sitemap = SEED_DIVISIONS.map((div) => ({
    url: `${baseUrl}/divisions/${div.slug}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const productRoutes: MetadataRoute.Sitemap = SEED_PRODUCTS.filter(
    (p) => p.isActive
  ).map((prod) => ({
    url: `${baseUrl}/configure/${prod.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...divisionRoutes,
    ...productRoutes,
    {
      url: `${baseUrl}/login`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/register`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
