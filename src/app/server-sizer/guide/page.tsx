import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle, AlertTriangle, Calculator } from "lucide-react";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { QuickAnswer } from "@/components/seo/quick-answer";
import { FAQSection } from "@/components/tools/faq-section";
import { WebAppSchema } from "@/components/seo/structured-data";
import { Card, CardContent } from "@/components/ui/card";
import { SITE_LAST_REVIEWED } from "@/lib/constants";
import { getSiteUrl } from "@/lib/utils";
import { defaultAssessmentInput, runAssessment } from "@/lib/sizing";

const url = `${getSiteUrl()}/server-sizer/guide`;

export const metadata: Metadata = {
  title: "Server Sizing Guide — How to Calculate CPU, RAM, Storage & Bandwidth",
  description:
    "A practical guide to server sizing: convert users into concurrent sessions, sessions into requests per second, and RPS into CPU, RAM, storage, bandwidth and database capacity. Includes formulas, a worked example and a 10-scenario reference table.",
  alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Server Sizing Guide — Calculate CPU, RAM, Storage & Bandwidth",
    description:
      "Formulas, a worked example and a 10-scenario reference table for sizing application, database and DR infrastructure.",
    url,
    type: "article",
  },
  twitter: {
    card: "summary_large_image",
    title: "Server Sizing Guide",
    description:
      "Turn users into concurrency, concurrency into RPS, and RPS into CPU, RAM, storage and bandwidth.",
  },
};

const SCENARIO_SIZES = [100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000];

function scenario(dau: number) {
  const base = defaultAssessmentInput();
  const result = runAssessment({
    ...base,
    concurrency: {
      ...base.concurrency,
      registeredUsers: Math.max(base.concurrency.registeredUsers, dau * 10),
      dau,
      mau: dau * 3,
      peakConcurrentUsers: 0,
    },
  });
  return {
    dau,
    peak: result.concurrency.peakConcurrentUsers,
    rps: result.rps.peakRps,
    cpu: result.cpu.requiredCores,
    instances: result.ha.totalInstances,
    dbRam: result.database.ramGb,
    monthly: result.cost.monthlyLocal,
    currency: result.cost.currency,
  };
}

const fmt = (value: number, dp = 0) =>
  value.toLocaleString("en-US", { maximumFractionDigits: dp });

const FAQS = [
  {
    question: "How many concurrent users should I plan for per 1,000 registered users?",
    answer:
      "Registered users are not concurrent users. A common planning range is 5–15% of daily active users online at peak, and daily active users are often 10–30% of registered users. For 1,000 registered users that typically means roughly 5–45 simultaneous sessions at peak. Measure your real peak before committing to hardware.",
  },
  {
    question: "How much RAM does a server need for 1,000 concurrent users?",
    answer:
      "RAM depends on how much memory each in-flight request holds and how long requests take, not on the user count alone. Using Little's Law, in-flight requests equal requests per second multiplied by average response time in seconds. Multiply that by memory per request, then add the operating system, application baseline and cache. Two applications with the same user count can need very different RAM.",
  },
  {
    question: "How many CPU cores do I need per 1,000 requests per second?",
    answer:
      "CPU cores equal requests per second multiplied by CPU time per request in seconds, divided by your target utilization, then increased for runtime overhead and a safety margin. At 1,000 RPS and 40 ms of CPU per request, that is 40 core-seconds per second; at 70% target utilization it needs about 57 cores before overhead. Measure CPU time per request with a profiler rather than guessing.",
  },
  {
    question: "Why is my server at 100% CPU when traffic looks low?",
    answer:
      "Low request volume can still saturate CPU when each request is expensive, when background jobs compete with live traffic, or when a single-threaded bottleneck serializes work. Check CPU time per request, database query time and garbage-collection pauses. Sizing by request rate alone hides per-request cost, which is why the calculator asks for milliseconds of CPU per request.",
  },
  {
    question: "How do I size a database server differently from an application server?",
    answer:
      "Databases are sized by working-set memory, connection count, IOPS and engine-specific rules, not by the application CPU formula. PostgreSQL and MySQL want enough RAM for the hot working set plus connections; SQL Server and Oracle add licensing constraints; MongoDB and Elasticsearch size by document/index footprint. Size the database from its own workload, then apply the chosen high-availability mode for replicas.",
  },
  {
    question: "How much bandwidth do I need for my application?",
    answer:
      "Peak bandwidth equals peak requests per second multiplied by the average request plus response size in kilobytes, multiplied by eight to convert to megabits, plus protocol overhead and replication or backup traffic. Monthly transfer uses average requests per second instead of peak. Media-heavy applications are dominated by response size; APIs are usually dominated by request count.",
  },
  {
    question: "What is the difference between high availability and disaster recovery?",
    answer:
      "High availability keeps the service running through a component failure, usually within one region, using redundant instances and automatic failover. Disaster recovery restores service after a region-level event and is defined by RTO (how long recovery may take) and RPO (how much data loss is acceptable). HA is measured in seconds; DR is measured in minutes or hours and costs accordingly.",
  },
  {
    question: "Should I use one large server or several smaller ones?",
    answer:
      "Several smaller instances usually win for availability and scaling, because a single large server is a single point of failure and cannot fail over. One large server can be simpler and cheaper for small, non-critical workloads. Match the count to your availability target: an N+1 or multi-AZ design needs at least two instances regardless of total capacity.",
  },
  {
    question: "How do I calculate storage growth over five years?",
    answer:
      "Add the initial database size to daily data growth multiplied by 365 and by the number of years. File storage reaches a steady state at uploads per day multiplied by average file size and retention days. Logs follow their own retention. Then divide by the compression ratio and multiply by the replication factor. Database storage grows without bound; file storage plateaus once deletions match uploads.",
  },
  {
    question: "Can I trust the cloud prices shown in the calculator?",
    answer:
      "The prices are indicative list prices from a versioned dataset with a fixed last-updated date, not a live quote. They are useful for comparing architectures and regions, but you should confirm the final figure with your provider account, committed-use discounts and any negotiated rates before procurement. The tool shows the pricing vintage so you always know how old the numbers are.",
  },
];

export default function ServerSizerGuidePage() {
  const scenarios = SCENARIO_SIZES.map(scenario);

  return (
    <>
      <WebAppSchema
        name="ServerSizer Pro"
        description="Universal infrastructure sizing calculator for CPU, RAM, storage, bandwidth, database, HA, DR and cloud cost."
        url={`${getSiteUrl()}/server-sizer`}
        category="Infrastructure sizing"
      />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "ServerSizer Pro", href: "/server-sizer" },
            { label: "Sizing guide" },
          ]}
        />

        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 sm:text-4xl">
          Server Sizing Guide: How to Calculate CPU, RAM, Storage and Bandwidth
        </h1>
        <p className="mt-3 text-gray-500 dark:text-gray-400">
          A transparent, repeatable method for turning expected users into infrastructure
          requirements — with the formulas, the assumptions, and a worked example you can
          check by hand.
        </p>
        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
          Reviewed {SITE_LAST_REVIEWED}
        </p>

        <div className="mt-6">
          <QuickAnswer
            question="How do you size a server for a web application?"
            answer="Size servers in a chain: convert daily active users into peak concurrent sessions, convert sessions into requests per second, then convert requests into CPU cores, RAM, storage, bandwidth and database capacity. Add redundancy for high availability and disaster recovery, then price the result. Every step needs a measured or clearly stated assumption."
            lastReviewed={SITE_LAST_REVIEWED}
            canonicalUrl={`${getSiteUrl()}/server-sizer/guide`}
          />
        </div>

        <div className="mt-6">
          <Link
            href="/server-sizer"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <Calculator className="h-4 w-4" />
            Open the sizing calculator
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <article className="mt-10 space-y-10 text-gray-600 dark:text-gray-400">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Why most server sizing goes wrong
            </h2>
            <p className="mt-3 leading-relaxed">
              The single most common mistake is sizing for <em>registered</em> users instead of{" "}
              <em>concurrent</em> users. If a platform has 100,000 registered accounts, that does
              not mean 100,000 people are using it at once. A realistic peak might be a few percent
              of daily active users, and daily active users are themselves a fraction of
              registrations. Sizing for the registered total over-provisions by an order of
              magnitude; sizing for a guessed &ldquo;concurrent&rdquo; number without a method under-provisions
              just as easily.
            </p>
            <p className="mt-3 leading-relaxed">
              The second mistake is sizing CPU from request count alone. Two applications serving
              1,000 requests per second can need wildly different CPU, because one spends 2 ms per
              request and the other spends 80 ms. You cannot size a server from traffic without
              knowing the cost of each request. That is why this method asks for milliseconds of
              CPU time and memory per in-flight request, and why it insists on measured values
              wherever possible.
            </p>
            <p className="mt-3 leading-relaxed">
              The third mistake is treating the database like an application server. Databases are
              bound by working-set memory, connections, IOPS and engine-specific behaviour. Using
              the web-tier CPU formula on a database produces numbers that look plausible and fail
              in production.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              The sizing chain
            </h2>
            <p className="mt-3 leading-relaxed">
              Every credible sizing exercise follows the same dependency order. Each stage consumes
              the output of the one before it, so an error early in the chain propagates. This is
              the order ServerSizer Pro uses:
            </p>
            <ol className="mt-4 space-y-2">
              {[
                "Audience → concurrency: daily active users × peak percentage, or a measured peak.",
                "Concurrency → request rate: requests per user per minute, peak and burst multipliers.",
                "Request rate → compute: CPU cores from CPU time per request; RAM from in-flight requests.",
                "Data → storage: database growth, uploads, logs, backups and archives over 1, 3 and 5 years.",
                "Request rate → bandwidth: request and response sizes, uploads, replication and backups.",
                "Database workload → database capacity: engine-specific CPU, RAM, connections and IOPS.",
                "Compute → resilience: instance counts for HA, and a second site for DR.",
                "Everything → cost: instance counts and storage priced against a dated provider dataset.",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              The formulas
            </h2>
            <p className="mt-3 leading-relaxed">
              These are the calculations the tool performs. They are deliberately simple and
              auditable; the value is in the assumptions, not in hidden complexity.
            </p>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Peak concurrency
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`peak_concurrent = DAU × (peak_percent / 100)
active_sessions = DAU × sessions_per_day`}
            </pre>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Request rate
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`avg_rps   = (peak_concurrent × requests_per_user_per_min × 60) / 3600
peak_rps  = avg_rps × peak_multiplier
burst_rps = peak_rps × burst_multiplier`}
            </pre>
            <p className="mt-2 text-sm leading-relaxed">
              Peak RPS drives capacity; average RPS drives monthly transfer volume. Burst RPS is
              what your autoscaling and queueing must absorb.
            </p>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              CPU cores
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`cores = (peak_rps × cpu_seconds_per_request)
        / (target_utilization / 100)
        × (1 + runtime_overhead)
        × (1 + safety_margin)`}
            </pre>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              RAM (Little&apos;s Law)
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`in_flight_requests = peak_rps × avg_response_seconds
ram = os_baseline
    + app_baseline
    + (in_flight_requests × memory_per_request)
    + cache`}
            </pre>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Storage over time
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`db(year_n)   = initial_db + (daily_growth × 365 × n)
files        = (uploads_per_day × avg_file_size) × retention_days
primary      = (db + files + logs + backups + archive)
               / (1 - compression) × replication_factor`}
            </pre>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Bandwidth
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`peak_mbps   = peak_rps × (req_kb + resp_kb) × 8 / 1000
monthly_gb  = avg_rps × (req_kb + resp_kb) × 86400 × 30 / (1024 × 1024)
              × (1 + overhead)`}
            </pre>

            <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Database
            </h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
{`connections = app_instances × pool_size_per_instance
iops        = peak_rps × (read_pct × read_iops + write_pct × write_iops)
db_ram      = hot_working_set + engine_overhead
replicas    = f(HA mode)`}
            </pre>
            <p className="mt-2 text-sm leading-relaxed">
              Each engine has its own planning constants. The tool carries separate rules for
              PostgreSQL, MySQL, SQL Server, Oracle, MongoDB, Redis and Elasticsearch rather than
              reusing the application formula.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Worked example: 5,000 daily active users
            </h2>
            <p className="mt-3 leading-relaxed">
              Suppose an application has 5,000 daily active users, a 10% peak concurrency, six
              requests per user per minute, and each request consumes 40 ms of CPU. Assume a 70%
              CPU target, 20% runtime overhead and a 30% safety margin.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800">
                    <th className="py-2 pr-4 font-medium">Step</th>
                    <th className="py-2 pr-4 font-medium">Calculation</th>
                    <th className="py-2 font-medium">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Peak concurrency", "5,000 × 10%", "500 users"],
                    ["Peak RPS", "500 × 6 req/min ÷ 60", "50 req/s"],
                    ["Raw CPU", "50 × 0.04 s", "2.0 cores"],
                    ["With 70% target", "2.0 ÷ 0.70", "2.86 cores"],
                    ["With overhead + margin", "2.86 × 1.20 × 1.30", "4.46 → 5 cores"],
                    ["Multi-AZ instances", "5 cores ÷ 2 vCPU, minimum 2 + 2", "4 instances"],
                  ].map((row, i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0 dark:border-gray-800/60">
                      <td className="py-2 pr-4 font-medium text-gray-900 dark:text-gray-100">{row[0]}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{row[1]}</td>
                      <td className="py-2 font-medium text-gray-900 dark:text-gray-100">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm leading-relaxed">
              Open the calculator with these inputs and every intermediate step appears in the
              result, so you can confirm the arithmetic instead of trusting a black box.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Ten reference scenarios: 100 to 100,000 daily active users
            </h2>
            <p className="mt-3 leading-relaxed">
              The table below is computed live by the same engine that powers the calculator, using
              the default workload assumptions. It is a starting point for a conversation, not a
              quote — replace the assumptions with your own measurements before buying hardware.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800">
                    <th className="py-2 pr-3 font-medium">DAU</th>
                    <th className="py-2 pr-3 font-medium">Peak users</th>
                    <th className="py-2 pr-3 font-medium">Peak RPS</th>
                    <th className="py-2 pr-3 font-medium">CPU cores</th>
                    <th className="py-2 pr-3 font-medium">Instances</th>
                    <th className="py-2 pr-3 font-medium">DB RAM</th>
                    <th className="py-2 font-medium">Monthly (USD)</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((s) => (
                    <tr key={s.dau} className="border-b border-gray-100 last:border-0 dark:border-gray-800/60">
                      <td className="py-2 pr-3 font-medium text-gray-900 dark:text-gray-100">{fmt(s.dau)}</td>
                      <td className="py-2 pr-3">{fmt(s.peak)}</td>
                      <td className="py-2 pr-3">{fmt(s.rps, 1)}</td>
                      <td className="py-2 pr-3">{fmt(s.cpu)}</td>
                      <td className="py-2 pr-3">{fmt(s.instances)}</td>
                      <td className="py-2 pr-3">{fmt(s.dbRam)} GB</td>
                      <td className="py-2">{fmt(s.monthly, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
              Default assumptions: 10% peak concurrency, 6 requests per user per minute, 40 ms CPU
              per request, 70% CPU target, multi-AZ high availability, indicative list pricing.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Common mistakes to avoid
            </h2>
            <ul className="mt-4 space-y-3">
              {[
                "Sizing for registered users instead of concurrent users.",
                "Guessing concurrent users instead of deriving or measuring them.",
                "Using one CPU-per-RPS rule for every application regardless of request cost.",
                "Sizing the database with the application-server formula.",
                "Forgetting OS, runtime and monitoring overhead.",
                "Treating file storage as if it grows forever — it plateaus at the retention limit.",
                "Ignoring replication and backup bandwidth when planning the network.",
                "Assuming a single server can meet an availability target that requires failover.",
                "Confusing RTO and RPO, or promising a recovery time the design cannot deliver.",
                "Presenting indicative cloud prices as a firm quote.",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              How to use ServerSizer Pro
            </h2>
            <ol className="mt-4 space-y-3">
              {[
                "Enter your audience: registered users, daily active users and peak concurrency, or a measured peak.",
                "Set the workload: requests per user per minute, peak and burst multipliers, CPU time per request and memory per request.",
                "Describe your data: database size and growth, uploads, retention and backup policy.",
                "Choose your database engine and high-availability mode — these change both capacity and cost.",
                "Review the calculation trace, warnings and assumptions on each result view.",
                "Export a procurement BOQ, a CSV summary, an Excel workbook or the full technical report as PDF.",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-6">
              <Link
                href="/server-sizer"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                <Calculator className="h-4 w-4" />
                Start sizing
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              What this method does not do
            </h2>
            <ul className="mt-4 space-y-2">
              {[
                "It does not replace load testing. Measure your real CPU time per request and response sizes.",
                "It does not guarantee a provider's price. Confirm list prices and discounts with your account team.",
                "It does not model every workload. Machine learning, video transcoding and real-time bidding need specialised profiles.",
                "It does not decide your architecture for you. It quantifies the trade-offs so you can decide.",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <FAQSection faqs={FAQS} title="Server sizing — frequently asked questions" />
          </section>

          <Card>
            <CardContent className="p-5">
              <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                Ready to apply this to your own application?{" "}
                <Link href="/server-sizer" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                  Open ServerSizer Pro
                </Link>{" "}
                — every number shows its formula, inputs and assumptions.
              </p>
            </CardContent>
          </Card>
        </article>
      </div>
    </>
  );
}
