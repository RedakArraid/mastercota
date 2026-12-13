import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/home", "/profile", "/cotisation", "/auth", "/api", "/offline"],
      },
    ],
    sitemap: `${APP_URL.replace(/\/$/, "")}/sitemap.xml`,
  };
}
