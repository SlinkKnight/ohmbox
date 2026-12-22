import { NextRequest, NextResponse } from "next/server";
import { loadDb, saveDb } from "@/lib/store";
import { requireApiKeyIfConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await loadDb();
  const item = db.components.find((c) => c.id === id);
  if (!item) {
    return NextResponse.json({ error: "Componente não encontrado" }, { status: 404 });
  }
  const movements = db.movements.filter((m) => m.componentId === id).slice(0, 30);
  return NextResponse.json({ item, movements });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = requireApiKeyIfConfigured(req);
  if (authError) return authError;

  const { id } = await context.params;
  const db = await loadDb();
  const idx = db.components.findIndex((c) => c.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Componente não encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const current = db.components[idx];
  const allowedKeys = [
    "partNumber",
    "name",
    "category",
    "subcategory",
    "minStock",
    "unit",
    "package",
    "location",
    "specs",
    "imageUrl",
    "datasheetUrl",
    "notes",
    "tags",
  ] as const;

  for (const key of allowedKeys) {
    if (body[key] !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (current as any)[key] = body[key];
    }
  }
  current.updatedAt = new Date().toISOString();
  await saveDb(db);
  return NextResponse.json({ item: current });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = requireApiKeyIfConfigured(req);
  if (authError) return authError;

  const { id } = await context.params;
  const db = await loadDb();
  const idx = db.components.findIndex((c) => c.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Componente não encontrado" }, { status: 404 });
  }

  const [removed] = db.components.splice(idx, 1);
  await saveDb(db);
  return NextResponse.json({ deleted: removed });
}
