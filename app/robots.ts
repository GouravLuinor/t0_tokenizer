import { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Built once into a file: production is a static export (no server).
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
