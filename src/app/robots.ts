import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://foundry-press-w2p.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/divisions/", "/configure/"],
        disallow: ["/admin", "/dashboard", "/api/"],
      },
    ],
    sitemap: `${baseUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
