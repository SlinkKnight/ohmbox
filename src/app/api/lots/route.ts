import { NextResponse } from "next/server";
import { loadDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await loadDb();
  return NextResponse.json({
    lots: db.lots,
    recentMovements: db.movements.slice(0, 40),
  });
}
