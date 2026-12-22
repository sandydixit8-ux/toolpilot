import { ADS_ENABLED, ADSENSE_PUBLISHER_ID } from "@/lib/constants";

// Ad unit registration.
// Verified 2026-12-04: slot 1500194516 is published by the live AdSense account
// (ca-pub-4061352218175288) — pagead requests use slotname=1500194516 and ad
// iframes render. The earlier "PLACEHOLDERS" comment was stale.
// All placements currently share one ad unit; create separate units in
// AdSense → Ads → By ad unit and map them here for placement-level reporting.
// Anchor ad stays off until NEXT_PUBLIC_ANCHOR_AD_SLOT is set.
export const ADS = {
  home: {
    topBanner: "1500194516",
    midArticle: "1500194516",
    bottomBanner: "1500194516",
  },
  blogList: "1500194516",
  blogPost: {
    afterContent: "1500194516",
    beforeCta: "1500194516",
  },
  toolsList: "1500194516",
  toolCategory: {
    banner: "1500194516",
    inArticle: "1500194516",
  },
  toolDetail: {
    inArticle: "1500194516",
    sidebar: "1500194516",
  },
  anchor: process.env.NEXT_PUBLIC_ANCHOR_AD_SLOT || "",
} as const;

export { ADS_ENABLED, ADSENSE_PUBLISHER_ID };