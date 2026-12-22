import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createProjectStore,
  ProjectLimitError,
  ProjectNotFoundError,
  type ProjectDb,
} from "./projects";

/**
 * The signed-in user's id, or null. Routes must never take the owner id from
 * the request body — tenant isolation depends on this value alone.
 */
export async function getUserId(): Promise<string | null> {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export function projectStore() {
  return createProjectStore(prisma as unknown as ProjectDb);
}

export function unauthorized() {
  return NextResponse.json(
    {
      success: false,
      error: { code: "UNAUTHORIZED", message: "Sign in to manage saved projects." },
    },
    { status: 401 }
  );
}

function isMissingTable(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  if (code === "P2021") return true;
  const message = error instanceof Error ? error.message : "";
  return /relation .* does not exist|does not exist in the current database|table .* does not exist/i.test(
    message
  );
}

export function projectError(error: unknown) {
  if (error instanceof ProjectNotFoundError) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: error.message } },
      { status: 404 }
    );
  }
  if (error instanceof ProjectLimitError) {
    return NextResponse.json(
      { success: false, error: { code: "PROJECT_LIMIT", message: error.message } },
      { status: 409 }
    );
  }
  if (isMissingTable(error)) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "PROJECTS_UNAVAILABLE",
          message:
            "Saved projects are not enabled on this database yet. Apply the SizingProject table migration, then retry.",
        },
      },
      { status: 503 }
    );
  }
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "PROJECT_ERROR",
        message: error instanceof Error ? error.message : "The project operation failed.",
      },
    },
    { status: 500 }
  );
}

export function badJson() {
  return NextResponse.json(
    { success: false, error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
    { status: 400 }
  );
}

export function badBody() {
  return NextResponse.json(
    { success: false, error: { code: "INVALID_BODY", message: "Request body must be a JSON object." } },
    { status: 400 }
  );
}
