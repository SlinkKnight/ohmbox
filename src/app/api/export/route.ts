import { NextRequest, NextResponse } from "next/server";
import { loadDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = await loadDb();
  const format = new URL(req.url).searchParams.get("format") || "csv";

  if (format === "json") {
    return new NextResponse(JSON.stringify(db, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="ohmbox-estoque.json"',
      },
    });
  }

  const header = [
    "partNumber",
    "name",
    "category",
    "subcategory",
    "quantity",
    "minStock",
    "unit",
    "package",
    "location",
    "specs",
    "datasheetUrl",
  ];
  const escapeCsv = (val: unknown) => {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = db.components.map((c) =>
    header.map((k) => escapeCsv(c[k as keyof typeof c])).join(",")
  );
  const csv = [header.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ohmbox-estoque.csv"',
    },
  });
}
