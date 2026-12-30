import { NextResponse } from "next/server";

import { db } from "~/server/db";

// Never prerender or cache: the answer must reflect the database right now, and the build has none.
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    // Check that the schema is present without reading any user data.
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
