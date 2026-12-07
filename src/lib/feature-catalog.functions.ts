import { createServerFn } from "@tanstack/react-start";
import { requireTier } from "./tier.server";
import type { FeatureCatalogPayload } from "./feature-catalog";

/** 完整目錄只喺伺服器核實會員後先回傳，唔隨公開頁面程式下載。 */
export const getFeatureCatalog = createServerFn({ method: "GET" })
  .middleware([requireTier("registered")])
  .handler(async (): Promise<FeatureCatalogPayload> => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const { FEATURE_CATALOG, FEATURE_STATS } = await import("./feature-catalog.server");
    return { rows: FEATURE_CATALOG, stats: FEATURE_STATS };
  });
