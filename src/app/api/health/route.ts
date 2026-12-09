import { sql } from "drizzle-orm";
import { cmsEnabled } from "@/lib/cms/client";
import { dbEnabled } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function GET() {
  // CMS mode and zero-config demo mode have no database of their own; process liveness is the health signal.
  if (cmsEnabled() || !dbEnabled()) return Response.json({ ok: true });
  try {
    const { db } = await import("@/db");
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
