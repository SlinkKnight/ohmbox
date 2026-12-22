import { NextResponse } from "next/server";
import { getStorageBackend, loadDb, buildSummary } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await loadDb();
  return NextResponse.json({
    ok: true,
    service: "ohmbox-api",
    storage: getStorageBackend(),
    apiKeyRequired: Boolean(process.env.OHMBOX_API_KEY?.trim()),
    summary: buildSummary(db.components),
    updatedAt: db.updatedAt,
  });
}
