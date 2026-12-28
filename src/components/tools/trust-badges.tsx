"use client";

import { Shield, Lock, Trash2, Zap } from "lucide-react";

type Props = {
  processingType?: "browser" | "server" | "ai" | "hybrid" | string;
};

export function TrustBadges({ processingType = "browser" }: Props) {
  const isBrowser = processingType === "browser";
  const isServer = processingType === "server";
  const badges = [
    {
      icon: Shield,
      label: "Privacy-first",
      description: isBrowser
        ? "This tool runs in your browser"
        : isServer
          ? "Submitted data is sent for processing"
          : "Secure handling; see Privacy Policy for details",
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-50 dark:bg-green-950/20",
    },
    {
      icon: Lock,
      label: "Secure connection",
      description: "HTTPS connection to ToolPilotPro",
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/20",
    },
    {
      icon: Trash2,
      label: isBrowser ? "No file upload" : "Limited processing",
      description: isBrowser
        ? "Your files stay on your device"
        : isServer
          ? "Submitted data leaves your device"
          : "Only needed data is sent for processing",
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-50 dark:bg-orange-950/20",
    },
    {
      icon: Zap,
      label: "Free to use",
      description: "No signup required",
      color: "text-yellow-600 dark:text-yellow-400",
      bg: "bg-yellow-50 dark:bg-yellow-950/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {badges.map((badge) => (
        <div
          key={badge.label}
          className={`flex flex-col items-center gap-2 rounded-xl ${badge.bg} px-3 py-4 text-center`}
        >
          <badge.icon className={`h-6 w-6 ${badge.color}`} />
          <div>
            <p className="text-xs font-semibold text-gray-900 dark:text-white">{badge.label}</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400">{badge.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
