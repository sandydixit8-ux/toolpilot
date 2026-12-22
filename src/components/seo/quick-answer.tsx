import { getSiteUrl } from "@/lib/utils";

/**
 * Answer-Engine Optimization (AEO) block.
 *
 * AI answer engines (Google AI Overviews, ChatGPT, Perplexity, Bing Copilot)
 * extract a short, self-contained, declarative answer near the top of a page.
 * This renders a concise question + 40-60 word answer, backed by `Speakable`
 * structured data. FAQ/Question markup is emitted once by `FAQSection` so a
 * page never contains competing or duplicate FAQ schema blocks.
 *
 * Keep answers factual and standalone: no pronouns referring to the page, no
 * "click below", just the answer a reader could quote on its own.
 */
export function QuickAnswer({
  question,
  answer,
  lastReviewed,
  canonicalUrl,
}: {
  question: string;
  answer: string;
  lastReviewed?: string;
  canonicalUrl?: string;
}) {
  const url = `${canonicalUrl || getSiteUrl()}#quick-answer`;

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
        Quick answer
      </p>
      <p className="mt-1 font-semibold text-gray-900 dark:text-gray-100">{question}</p>
      <p
        id="quick-answer"
        className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300"
        itemProp="text"
      >
        {answer}
      </p>
      {/* Speakable tells voice assistants which passage to read aloud. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            url,
            ...(lastReviewed ? { dateModified: lastReviewed } : {}),
            speakable: {
              "@type": "SpeakableSpecification",
              cssSelector: ["#quick-answer"],
            },
          })
            .replace(/</g, "\\u003c")
            .replace(/>/g, "\\u003e"),
        }}
      />
    </div>
  );
}
