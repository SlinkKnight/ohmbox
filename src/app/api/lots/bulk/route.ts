import { NextRequest, NextResponse } from "next/server";
import { applyBulkLot } from "@/lib/store";
import { requireApiKeyIfConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const authError = requireApiKeyIfConfigured(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    if (!Array.isArray(body?.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Envie 'items': [{ partNumber, quantity, location?, ... }]" },
        { status: 400 }
      );
    }

    const result = await applyBulkLot({
      label: typeof body.label === "string" ? body.label : `Lote ${new Date().toISOString().slice(0, 10)}`,
      notes: body.notes,
      source: body.source ?? "api",
      items: body.items,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao importar lote" },
      { status: 500 }
    );
  }
}
