import { NextResponse } from "next/server";

import { db } from "~/server/db";

// Never prerender or cache: the answer must reflect the database right now, and the build has none.
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * Health check for deploy checks and uptime probes: 200 when the app can query its migrated
 * database, 503 when it can't (unreachable, empty or unmigrated). Unauthenticated, so it returns no data and no error details.
 */
export async function GET() {
  try {
    // A table from the schema, not a bare SELECT 1: SQLite creates a missing database file on
    // connect, so SELECT 1 would pass against a wrong DATABASE_URL. LIMIT 0 reads no rows.
    await db.$queryRaw`SELECT 1 FROM "User" LIMIT 0`;
    return NextResponse.json({ ok: true }, { status: 200, headers: noStore });
  } catch (error) {
    console.error("[health] database check failed:", error);
    return NextResponse.json(
      { ok: false, error: "database unavailable" },
      { status: 503, headers: noStore },
    );
  }
}
