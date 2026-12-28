import { NextRequest, NextResponse } from "next/server";
import { computeSizing, normalizeInput, validateInput } from "@/lib/server-sizing/engine";

export const runtime = "nodejs";

/**
 * POST /api/tools/server-sizing
 *
 * Stateless sizing calculator. Accepts a partial SizingInput and returns the
 * full calculation. No data is stored or logged.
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

  const { input } = normalizeInput(body as Record<string, never>);
  const errors = validateInput(input);

  if (errors.length > 0) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: errors[0], details: errors } },
      { status: 422 }
    );
  }

  return NextResponse.json({ success: true, data: computeSizing(input) });
}
