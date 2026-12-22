import { NextRequest, NextResponse } from "next/server";
import { adjustComponentStock } from "@/lib/store";
import { requireApiKeyIfConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = requireApiKeyIfConfigured(req);
  if (authError) return authError;

  const { id } = await context.params;
  const body = await req.json();

  if (typeof body?.delta !== "number" && typeof body?.set !== "number") {
    return NextResponse.json(
      { error: "Envie 'delta' (ex: 10 ou -2) ou 'set' (ex: 25)." },
      { status: 400 }
    );
  }

  const result = await adjustComponentStock(id, {
    delta: body.delta,
    set: body.set,
    reason: body.reason,
    source: body.source ?? "ui",
    location: body.location,
  });

  if (!result) {
    return NextResponse.json({ error: "Componente não encontrado" }, { status: 404 });
  }

  return NextResponse.json(result);
}
