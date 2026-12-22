import type { MetadataRoute } from "next";
import { prisma, withDbRetry } from "@/lib/prisma";
import { allTools } from "@/config/tools";
import { comparisons } from "@/config/comparisons";
import { isBlogIndexable, isComparisonIndexable, isToolIndexable } from "@/lib/indexing";
import { LEGAL } from "@/config/legal";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.toolpilotpro.in";

  const staticPages = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily" as const, priority: 1 },
    { url: `${baseUrl}/tools`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${baseUrl}/blog`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${baseUrl}/server-sizer`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.9 },
    { url: `${baseUrl}/server-sizer/guide`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    // Legal pages carry the one review date from config/legal, not the build time.
    { url: `${baseUrl}/privacy`, lastModified: new Date(LEGAL.updatedIso), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: new Date(LEGAL.updatedIso), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${baseUrl}/cookies`, lastModified: new Date(LEGAL.updatedIso), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${baseUrl}/disclaimer`, lastModified: new Date(LEGAL.updatedIso), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${baseUrl}/editorial-policy`, lastModified: new Date(LEGAL.updatedIso), changeFrequency: "monthly" as const, priority: 0.3 },
    { url: `${baseUrl}/author/sandy-dixit`, lastModified: new Date(LEGAL.updatedIso), changeFrequency: "monthly" as const, priority: 0.4 },
  ];

  const categoryPages = ["pdf", "image", "calculators", "career", "business", "developer", "ai", "translation", "video"].map((cat) => ({
    url: `${baseUrl}/tools/${cat}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const hubPages = [
    { url: `${baseUrl}/tools/us-tax-calculators`, priority: 0.85 },
    { url: `${baseUrl}/tools/uk-tax-calculators`, priority: 0.85 },
  ].map((h) => ({
    url: h.url,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: h.priority,
  }));

  // Only pages we actually stand behind: see src/lib/indexing.ts. A sitemap
  // full of thin URLs is what produced the "Low value content" verdict.
  const toolPages = allTools
    .filter((tool) => isToolIndexable(tool.slug))
    .map((tool) => ({
      url: `${baseUrl}/tools/${tool.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

  const comparisonPages = isComparisonIndexable()
    ? comparisons.map((c) => ({
        url: `${baseUrl}/tools/${c.a}-vs-${c.b}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }))
    : [];

  let blogPages: MetadataRoute.Sitemap = [];
  try {
    const posts = await withDbRetry(() =>
      prisma.blogPost.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true, content: true },
      })
    );
    blogPages = posts
      .filter((post) => isBlogIndexable(post.content))
      .map((post) => ({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }));
  } catch {
    // DB not available at build time — skip blog posts
  }

  return [...staticPages, ...categoryPages, ...hubPages, ...toolPages, ...comparisonPages, ...blogPages];
}
