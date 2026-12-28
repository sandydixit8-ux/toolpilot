import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

const PURPOSES = ["analytics", "ads", "affiliate", "marketing"] as const;

/**
 * Append-only consent audit record. Uses the existing AuditLog table so no
 * database migration is required. The visitor id is hashed and no IP address
 * or raw identifier is stored.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      noticeVersion?: unknown;
      purposes?: Record<string, unknown>;
      method?: unknown;
      decidedAt?: unknown;
      visitorId?: unknown;
    };

    const noticeVersion = typeof body.noticeVersion === "string" ? body.noticeVersion.slice(0, 40) : "unknown";
    const method =
      body.method === "cmp" || body.method === "withdrawal" || body.method === "banner" ? body.method : "banner";
    const decidedAt = typeof body.decidedAt === "string" ? body.decidedAt.slice(0, 40) : new Date().toISOString();
    const visitorId = typeof body.visitorId === "string" ? body.visitorId : "anonymous";
    const visitorHash = createHash("sha256").update(visitorId).digest("hex");

    const purposes: Record<string, boolean> = {};
    for (const purpose of PURPOSES) purposes[purpose] = body.purposes?.[purpose] === true;

    await prisma.auditLog.create({
      data: {
        action: "CONSENT_SET",
        entity: "privacy-consent",
        entityId: visitorHash.slice(0, 24),
        details: JSON.stringify({ noticeVersion, purposes, method, decidedAt }),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[ConsentLog] failed to record consent", error instanceof Error ? error.message : "unknown");
    // A logging failure must never block a consent choice in the UI.
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
