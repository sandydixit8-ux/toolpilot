import { NextRequest, NextResponse } from "next/server";
import {
  getUserId,
  projectStore,
  projectError,
  unauthorized,
  badJson,
  badBody,
} from "@/lib/sizing/project-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/tools/server-sizer/projects
 * Lists the signed-in user's active projects. No cross-tenant reads.
 */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const data = await projectStore().list(userId);
    return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return projectError(error);
  }
}

/**
 * POST /api/tools/server-sizer/projects
 * Body: { name?: string, input: AssessmentInput }
 */
export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badJson();
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return badBody();

  const { name, input } = body as { name?: unknown; input?: unknown };
  if (input === undefined) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "MISSING_INPUT", message: "Provide an `input` object with the assessment inputs." },
      },
      { status: 400 }
    );
  }

  try {
    const data = await projectStore().create(userId, {
      name: typeof name === "string" ? name : undefined,
      input,
    });
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    return projectError(error);
  }
}
