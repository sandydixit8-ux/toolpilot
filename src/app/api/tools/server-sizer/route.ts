import { NextRequest, NextResponse } from "next/server";
import {
  normalizeAssessmentInput,
  runAssessment,
  getPricingMetadata,
  defaultAssessmentInput,
} from "@/lib/sizing";

export const runtime = "nodejs";

/**
 * POST /api/tools/server-sizer
 *
 * Stateless full infrastructure assessment. Accepts a partial AssessmentInput,
 * fills gaps from the documented defaults, and returns every module output with
 * its formula trace, assumptions and warnings. Nothing is stored.
 */
export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_BODY", message: "Request body must be a JSON object." } },
      { status: 400 }
    );
  }

  try {
    const result = runAssessment(normalizeAssessmentInput(body));
    return NextResponse.json(
      { success: true, data: result },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "ASSESSMENT_FAILED",
          message: error instanceof Error ? error.message : "The assessment could not be completed.",
        },
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/tools/server-sizer
 *
 * Describes the endpoint, the pricing dataset vintage, and a minimal example.
 * Useful for API consumers and uptime checks.
 */
export async function GET() {
  const pricing = getPricingMetadata();
  return NextResponse.json({
    success: true,
    data: {
      endpoint: "/api/tools/server-sizer",
      method: "POST",
      description:
        "Universal web-application infrastructure sizing: concurrency, RPS, CPU, RAM, database, storage, bandwidth, HA, DR, environments, cost and BOQ.",
      pricing: {
        version: pricing.version,
        lastUpdated: pricing.lastUpdated,
        fxLastUpdated: pricing.fxLastUpdated,
        currencies: Object.keys(pricing.fx),
      },
      example: {
        concurrency: { dau: 5000, peakConcurrentPercent: 10 },
        cpu: { cpuMsPerRequest: 40 },
        ha: { mode: "multi-az", availabilityTargetPercent: 99.9 },
        pricing: { provider: "aws", region: "ap-south-1", currency: "INR" },
      },
      defaults: defaultAssessmentInput(),
    },
  });
}
