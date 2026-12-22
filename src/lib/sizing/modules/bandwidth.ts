import type { BandwidthInput, BandwidthOutput } from "../types";
import { n, round } from "../utils";

/**
 * Converts request/response payloads and background transfers into network
 * capacity. Peak RPS drives link sizing; average RPS drives monthly egress.
 */
export function calculateBandwidth(input: BandwidthInput): BandwidthOutput {
  const steps: BandwidthOutput["steps"] = [];
  const assumptions: BandwidthOutput["assumptions"] = [];
  const warnings: string[] = [];

  const overhead = Math.max(0, input.overheadPercent) / 100;
  const peakRps = Math.max(0, input.peakRps);
  const avgRps = Math.max(0, input.avgRps);

  const requestMbps = (peakRps * Math.max(0, input.avgRequestKb) * 1024 * 8) / 1e6;
  const responseMbps = (peakRps * Math.max(0, input.avgResponseKb) * 1024 * 8) / 1e6;
  const uploadMbps =
    (Math.max(0, input.uploadsPerDay) * Math.max(0, input.avgUploadMb) * 1024 * 1024 * 8) / (86_400 * 1e6);
  const replicationMbps = Math.max(0, input.replicationMbps);
  const backupWindowHours = Math.max(0.1, input.backupWindowHours);
  const backupMbps = (Math.max(0, input.backupGb) * 1024 * 8) / (backupWindowHours * 3600);

  const subtotal = requestMbps + responseMbps + uploadMbps + replicationMbps + backupMbps;
  const totalMbps = subtotal * (1 + overhead);
  const monthlyTransferGb =
    (avgRps * 86_400 * 30 * (Math.max(0, input.avgRequestKb) + Math.max(0, input.avgResponseKb)) * 1024) / 1024 ** 3;

  steps.push({
    label: "Request bandwidth",
    formula: `peak RPS × request KB × 1,024 × 8 ÷ 1e6 = ${n(peakRps)} × ${n(input.avgRequestKb, 2)}`,
    result: `${n(requestMbps)} Mbps`,
  });
  steps.push({
    label: "Response bandwidth",
    formula: `peak RPS × response KB × 1,024 × 8 ÷ 1e6 = ${n(peakRps)} × ${n(input.avgResponseKb, 2)}`,
    result: `${n(responseMbps)} Mbps`,
  });
  steps.push({
    label: "Upload bandwidth",
    formula: `uploads/day × MB × 8 ÷ 86,400 s`,
    result: `${n(uploadMbps, 3)} Mbps`,
  });
  steps.push({
    label: "Replication + backup",
    formula: `replication ${n(replicationMbps)} Mbps + backup ${n(input.backupGb)} GB over ${n(backupWindowHours, 1)} h`,
    result: `${n(replicationMbps)} + ${n(backupMbps)} Mbps`,
  });
  steps.push({
    label: "Total with protocol overhead",
    formula: `subtotal × (1 + ${n(input.overheadPercent, 1)}%)`,
    result: `${n(totalMbps)} Mbps (${n(totalMbps / 1000, 3)} Gbps)`,
  });
  steps.push({
    label: "Monthly transfer",
    formula: `avg RPS × 86,400 × 30 × payload`,
    result: `${n(monthlyTransferGb, 1)} GB`,
  });

  assumptions.push({
    label: "Protocol overhead",
    value: `${n(input.overheadPercent, 1)}%`,
    risk: "Low",
    note: "TLS handshakes, headers, retries and keep-alive chatter add bytes beyond the payload itself.",
  });
  assumptions.push({
    label: "Backup window",
    value: `${n(backupWindowHours, 1)} hours`,
    risk: "Medium",
    note: "A shorter window needs more bandwidth; a longer one risks overlapping the next backup.",
  });

  if (monthlyTransferGb > 5_000) {
    warnings.push("Monthly transfer above 5 TB: serve static assets through a CDN and negotiate committed egress pricing.");
  }
  if (totalMbps > 1_000) {
    warnings.push("Peak bandwidth above 1 Gbps: plan redundant uplinks and a load balancer that can saturate them.");
  }

  return {
    requestMbps: round(requestMbps, 3),
    responseMbps: round(responseMbps, 3),
    uploadMbps: round(uploadMbps, 4),
    replicationMbps: round(replicationMbps, 3),
    backupMbps: round(backupMbps, 3),
    totalMbps: round(totalMbps),
    totalGbps: round(totalMbps / 1000, 4),
    monthlyTransferGb: round(monthlyTransferGb, 1),
    steps,
    assumptions,
    warnings,
  };
}
