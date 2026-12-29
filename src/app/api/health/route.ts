import { NextResponse } from "next/server";

import { db } from "~/server/db";

// Never prerender or cache: the answer must reflect the database right now, and the build has none.
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * Health check for deploy checks and uptime probes: 200 when the app can query its database,
 * 503 when it can't. Unauthenticated, so it returns no data and no error details.
 */
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true }, { status: 200, headers: noStore });
  } catch (error) {
    console.error("[health] database check failed:", error);
    return NextResponse.json(
      { ok: false, error: "database unavailable" },
      { status: 503, headers: noStore },
    );
  }
}
