import type { MetadataRoute } from "next";
import { getStoreSettings } from "@/lib/queries";
import { safeHttpUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getStoreSettings();
  const base = (safeHttpUrl(settings.production_domain) || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/pharmacist", "/medicines"],
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
