import type { Metadata } from "next";
import { ServerSizerWorkspace } from "@/components/server-sizer/workspace";
import { getSiteUrl } from "@/lib/utils";

const url = `${getSiteUrl()}/server-sizer`;

export const metadata: Metadata = {
  title: "ServerSizer Pro — Universal Infrastructure Sizing Calculator",
  description:
    "Calculate server, CPU, RAM, database, storage and bandwidth requirements for any web application. Every result shows its formula, assumptions and risk, with a procurement-ready BOQ and technical report.",
  alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: {
    title: "ServerSizer Pro — Universal Infrastructure Sizing",
    description:
      "Concurrency, RPS, CPU, RAM, database, storage, bandwidth, HA, DR and cost — calculated transparently.",
    url,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ServerSizer Pro — Universal Infrastructure Sizing",
    description:
      "Concurrency, RPS, CPU, RAM, database, storage, bandwidth, HA, DR and cost — calculated transparently.",
  },
};

export default function ServerSizerPage() {
  return <ServerSizerWorkspace />;
}
