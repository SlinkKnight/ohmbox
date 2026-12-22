import { NextRequest, NextResponse } from "next/server";
import { buildSummary, createComponent, getStorageBackend, loadDb } from "@/lib/store";
import { requireApiKeyIfConfigured } from "@/lib/auth";
import { CategoryId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = await loadDb();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "all") as CategoryId | "all";
  const subcategory = (searchParams.get("subcategory") || "all").trim();
  const stockFilter = searchParams.get("stock") || "all"; // all | in | out | low
  const sort = searchParams.get("sort") || "default"; // default | qty_desc | qty_asc | part_asc

  let filtered = db.components.slice();

  if (category !== "all") {
    filtered = filtered.filter((c) => c.category === category);
  }
  if (subcategory !== "all" && subcategory !== "") {
    filtered = filtered.filter((c) => c.subcategory === subcategory);
  }
  if (stockFilter === "in") {
    filtered = filtered.filter((c) => c.quantity > 0);
  } else if (stockFilter === "out") {
    filtered = filtered.filter((c) => c.quantity === 0);
  } else if (stockFilter === "low") {
    filtered = filtered.filter((c) => c.quantity > 0 && c.quantity <= c.minStock);
  }

  if (q) {
    filtered = filtered.filter((c) => {
      const hay = [
        c.partNumber,
        c.name,
        c.subcategory,
        c.package,
        c.location,
        c.specs,
        c.eiaCode ?? "",
        ...(c.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  if (sort === "qty_desc") {
    filtered.sort((a, b) => b.quantity - a.quantity || a.partNumber.localeCompare(b.partNumber));
  } else if (sort === "qty_asc") {
    filtered.sort((a, b) => a.quantity - b.quantity || a.partNumber.localeCompare(b.partNumber));
  } else if (sort === "part_asc") {
    filtered.sort((a, b) => a.partNumber.localeCompare(b.partNumber, "pt-BR", { numeric: true }));
  }

  return NextResponse.json({
    items: filtered,
    total: filtered.length,
    storage: getStorageBackend(),
    summary: buildSummary(db.components),
  });
}

export async function POST(req: NextRequest) {
  const authError = requireApiKeyIfConfigured(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    if (!body?.partNumber || typeof body.partNumber !== "string") {
      return NextResponse.json({ error: "Campo obrigatório: partNumber" }, { status: 400 });
    }
    const item = await createComponent(body);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao criar componente" },
      { status: 500 }
    );
  }
}
