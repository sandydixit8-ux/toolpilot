import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAY = 24 * 60 * 60 * 1000;
const MONTH_24 = 24 * 30 * DAY;

async function authorize(request: Request): Promise<boolean> {
  const secret = process.env.HEALTH_CRON_SECRET;
  const header = request.headers.get("authorization") || "";
  if (secret && header === `Bearer ${secret}`) return true;
  const admin = await requireAdmin();
  return !admin.error;
}

/**
 * Policy-backed retention cleanup. Dry-run by default so no production data is
 * removed without an explicit follow-up request.
 *
 * Rules implemented (all from the published Privacy Policy / retention
 * schedule):
 * - Contact submissions: 24 months from creation.
 * - Newsletter subscribers: 30 days after an unsubscribe was recorded.
 * - File processing jobs: 24 hours after creation.
 *
 * Deliberately NOT implemented: IP/pageview log trimming (90 days in the
 * policy) because DPDP Rule 6(e) suggests a one-year minimum — counsel must
 * reconcile this first. No other table periods were invented.
 */
export async function POST(request: Request) {
  if (!(await authorize(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({})) as { dryRun?: boolean };
  const dryRun = body.dryRun !== false;
  const now = Date.now();

  try {
    const targets = {
      contactSubmission: { createdAt: { lt: new Date(now - MONTH_24) } },
      newsletterSubscriber: {
        confirmed: false,
        unsubscribedAt: { lt: new Date(now - 30 * DAY) },
      },
      fileProcessingJob: { createdAt: { lt: new Date(now - DAY) } },
    };

    const [contacts, newsletter, jobs] = await Promise.all([
      prisma.contactSubmission.count({ where: targets.contactSubmission }),
      prisma.newsletterSubscriber.count({ where: targets.newsletterSubscriber }),
      prisma.fileProcessingJob.count({ where: targets.fileProcessingJob }),
    ]);

    if (dryRun) {
      return NextResponse.json({
        dryRun: true,
        wouldDelete: { contacts, newsletter, jobs },
        rules: ["contact: 24 months", "newsletter: 30 days after unsubscribe", "file job: 24 hours"],
      });
    }

    const [deletedContacts, deletedNewsletter, deletedJobs] = await Promise.all([
      prisma.contactSubmission.deleteMany({ where: targets.contactSubmission }),
      prisma.newsletterSubscriber.deleteMany({ where: targets.newsletterSubscriber }),
      prisma.fileProcessingJob.deleteMany({ where: targets.fileProcessingJob }),
    ]);

    return NextResponse.json({
      dryRun: false,
      deleted: { contacts: deletedContacts.count, newsletter: deletedNewsletter.count, jobs: deletedJobs.count },
      at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Retention]", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Retention run failed" }, { status: 500 });
  }
}
