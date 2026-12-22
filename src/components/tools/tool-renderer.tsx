"use client";

import { Suspense, useEffect } from "react";
import { getToolComponent } from "@/components/tools";
import { Card, CardContent } from "@/components/ui/card";
import { usePathname } from "next/navigation";
import { gaEvent } from "@/lib/analytics";
import { CONSENT_EVENT, CONSENT_KEY, hasConsent } from "@/lib/consent";

function ToolSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-6 w-32 rounded bg-gray-200 dark:bg-gray-700" />
      <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-700" />
      <div className="h-40 rounded-lg bg-gray-100 dark:bg-gray-800" />
      <div className="flex gap-3">
        <div className="h-10 w-28 rounded-lg bg-gray-200 dark:bg-gray-700" />
        <div className="h-10 w-28 rounded-lg bg-gray-200 dark:bg-gray-700" />
      </div>
    </div>
  );
}

function TrackToolUsage({ slug }: { slug: string }) {
  const pathname = usePathname();
  useEffect(() => {
    const record = () => {
      // GA4: measure which tools get views so you can invest content there.
      gaEvent("tool_view", { tool_slug: slug, page_path: pathname });
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "tool_view",
          page: slug,
          metadata: {
            path: pathname,
            automated:
              navigator.webdriver === true ||
              new URLSearchParams(window.location.search).has("_qa"),
          },
        }),
      }).catch(() => {});
    };
    if (hasConsent(localStorage.getItem(CONSENT_KEY), "analytics")) {
      record();
      return;
    }
    const onConsent = () => {
      if (hasConsent(localStorage.getItem(CONSENT_KEY), "analytics")) record();
    };
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, [slug, pathname]);
  return null;
}

export function ToolRenderer({ slug }: { slug: string }) {
  const ToolComponent = getToolComponent(slug);

  if (!ToolComponent) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center min-h-[300px] border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-center">
            <p className="text-lg font-medium text-gray-700 dark:text-gray-300">Coming Soon</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              This tool is under development
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <TrackToolUsage slug={slug} />
        <Suspense fallback={<ToolSkeleton />}>
          <ToolComponent />
        </Suspense>
      </CardContent>
    </Card>
  );
}
