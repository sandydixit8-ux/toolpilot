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

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/tools/server-sizer/projects/:id
 * Returns one project, only if it belongs to the signed-in user.
 */
export async function GET(_request: NextRequest, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { id } = await params;

  try {
    const data = await projectStore().get(userId, id);
    return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return projectError(error);
  }
}

/**
 * PATCH /api/tools/server-sizer/projects/:id
 * Body: { name?: string, input?: AssessmentInput }
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badJson();
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return badBody();

  const { name, input } = body as { name?: unknown; input?: unknown };
  if (name === undefined && input === undefined) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "EMPTY_PATCH", message: "Provide `name`, `input`, or both." },
      },
      { status: 400 }
    );
  }

  try {
    const data = await projectStore().update(userId, id, {
      name: typeof name === "string" ? name : undefined,
      input,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return projectError(error);
  }
}

/**
 * DELETE /api/tools/server-sizer/projects/:id
 * Soft-deletes (archives) the project. The row is retained for audit.
 */
export async function DELETE(_request: NextRequest, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { id } = await params;

  try {
    const data = await projectStore().archive(userId, id);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return projectError(error);
  }
}
