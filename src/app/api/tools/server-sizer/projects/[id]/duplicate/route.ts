import { NextRequest, NextResponse } from "next/server";
import { getUserId, projectStore, projectError, unauthorized } from "@/lib/sizing/project-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/tools/server-sizer/projects/:id/duplicate
 * Copies the project's inputs into a new project owned by the same user.
 */
export async function POST(_request: NextRequest, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { id } = await params;

  try {
    const data = await projectStore().duplicate(userId, id);
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) {
    return projectError(error);
  }
}
