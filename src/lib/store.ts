import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import {
  BulkLotInputItem,
  CategoryId,
  ComponentItem,
  InventoryDatabase,
  LotEntry,
  LotEntryItem,
  StockMovement,
} from "./types";
import { createSeedDatabase } from "./seed-data";

export type StorageBackend = "supabase" | "local-json" | "tmp-json";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "inventory.json");
const TMP_DATA_FILE = path.join(os.tmpdir(), "ohmbox-inventory.json");

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getStorageBackend(): StorageBackend {
  if (isSupabaseConfigured()) return "supabase";
  if (process.env.VERCEL === "1" || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return "tmp-json";
  }
  return "local-json";
}

function getJsonFilePath(): string {
  return getStorageBackend() === "tmp-json" ? TMP_DATA_FILE : LOCAL_DATA_FILE;
}

async function supabaseRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = process.env.SUPABASE_URL!.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(`${baseUrl}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase error (${res.status}): ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

async function readSupabaseDb(): Promise<InventoryDatabase> {
  const rows = await supabaseRequest<Array<{ id: string; data: InventoryDatabase }>>(
    "ohmbox_state?id=eq.main&select=id,data"
  );
  if (rows.length > 0 && rows[0].data?.components?.length) {
    return rows[0].data;
  }
  const seed = createSeedDatabase();
  await writeSupabaseDb(seed);
  return seed;
}

async function writeSupabaseDb(db: InventoryDatabase): Promise<void> {
  await supabaseRequest("ohmbox_state", {
    method: "POST",
    headers: {
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      id: "main",
      data: db,
      updated_at: new Date().toISOString(),
    }),
  });
}

function readLocalDb(): InventoryDatabase {
  const filePath = getJsonFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw) as InventoryDatabase;
      if (Array.isArray(parsed.components)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to recreating seed below
  }
  const seed = createSeedDatabase();
  writeLocalDb(seed);
  return seed;
}

function writeLocalDb(db: InventoryDatabase): void {
  const filePath = getJsonFilePath();
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Fallback to tmp if local FS is read-only
    fs.writeFileSync(TMP_DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  }
}

export async function loadDb(): Promise<InventoryDatabase> {
  if (isSupabaseConfigured()) {
    return readSupabaseDb();
  }
  return readLocalDb();
}

export async function saveDb(db: InventoryDatabase): Promise<void> {
  db.updatedAt = new Date().toISOString();
  if (isSupabaseConfigured()) {
    await writeSupabaseDb(db);
  } else {
    writeLocalDb(db);
  }
}

export function normalizePartKey(input: string): string {
  return input
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[Ω]/g, "R")
    .replace(/[µμ]/g, "U")
    .replace(/BE$|N$|B$|UB$|E$/g, "")
    .replace(/[^A-Z0-9.]/g, "");
}

function findBestMatch(components: ComponentItem[], partNumber: string): ComponentItem | undefined {
  const exact = components.find(
    (c) => c.partNumber.toLowerCase() === partNumber.trim().toLowerCase()
  );
  if (exact) return exact;

  const target = normalizePartKey(partNumber);
  if (!target) return undefined;

  const direct = components.find((c) => {
    const ck = normalizePartKey(c.partNumber);
    if (ck === target) return true;
    if (c.category === "cmos-4000") {
      const bare = ck.replace(/^CD/, "");
      const tBare = target.replace(/^CD/, "").replace(/^HEF/, "").replace(/^MC1/, "");
      if (bare && bare === tBare) return true;
    }
    return false;
  });
  if (direct) return direct;

  // Match capacitor EIA code or compact value
  return components.find((c) => {
    if (c.eiaCode && target === c.eiaCode) return true;
    const alt = `R${target}`;
    if (normalizePartKey(c.partNumber) === alt) return true;
    return false;
  });
}

function defaultImageForCategory(category: CategoryId, pkg?: string): string {
  if (category === "resistor") return "/images/resistor-axial.jpg";
  if (category === "capacitor") return "/images/cap-ceramic.jpg";
  if (pkg?.toUpperCase().includes("24")) return "/images/cmos-dip24.jpg";
  if (pkg?.toUpperCase().includes("14")) return "/images/cmos-dip14.jpg";
  return "/images/cmos-dip16.jpg";
}

export function buildSummary(components: ComponentItem[]) {
  const byCategory: Record<CategoryId, { count: number; units: number }> = {
    "cmos-4000": { count: 0, units: 0 },
    resistor: { count: 0, units: 0 },
    capacitor: { count: 0, units: 0 },
    other: { count: 0, units: 0 },
  };
  let totalUnits = 0;
  let inStockCount = 0;
  for (const item of components) {
    byCategory[item.category].count += 1;
    byCategory[item.category].units += item.quantity;
    totalUnits += item.quantity;
    if (item.quantity > 0) inStockCount += 1;
  }
  return {
    totalComponents: components.length,
    totalUnits,
    inStockCount,
    outOfStockCount: components.length - inStockCount,
    byCategory,
  };
}

export async function createComponent(
  input: Partial<ComponentItem> & { partNumber: string; name?: string }
): Promise<ComponentItem> {
  const db = await loadDb();
  const now = new Date().toISOString();
  const category: CategoryId = input.category ?? "other";
  const partNumber = input.partNumber.trim();
  const slug = partNumber.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const id = `${category}-${slug}-${crypto.randomBytes(2).toString("hex")}`;

  const item: ComponentItem = {
    id,
    partNumber,
    name: input.name?.trim() || partNumber,
    category,
    subcategory: input.subcategory?.trim() || (category === "other" ? "Diversos" : "Geral"),
    quantity: Math.max(0, Number(input.quantity ?? 0)),
    minStock: Math.max(0, Number(input.minStock ?? 2)),
    unit: input.unit?.trim() || "un",
    package: input.package?.trim() || "PTH",
    location: input.location?.trim() || "",
    specs: input.specs?.trim() || "",
    imageUrl: input.imageUrl?.trim() || defaultImageForCategory(category, input.package),
    datasheetUrl:
      input.datasheetUrl?.trim() ||
      `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(partNumber)}`,
    notes: input.notes?.trim() || "",
    tags: input.tags ?? [category, partNumber.toLowerCase()],
    createdAt: now,
    updatedAt: now,
  };

  db.components.unshift(item);

  if (item.quantity > 0) {
    db.movements.unshift({
      id: `mov-${crypto.randomUUID()}`,
      componentId: item.id,
      partNumber: item.partNumber,
      delta: item.quantity,
      previousQty: 0,
      newQty: item.quantity,
      reason: "Cadastro inicial",
      source: "api",
      createdAt: now,
    });
  }

  await saveDb(db);
  return item;
}

export async function adjustComponentStock(
  id: string,
  options: {
    delta?: number;
    set?: number;
    reason?: string;
    source?: StockMovement["source"];
    location?: string;
  }
): Promise<{ item: ComponentItem; movement: StockMovement } | null> {
  const db = await loadDb();
  const idx = db.components.findIndex((c) => c.id === id);
  if (idx === -1) return null;

  const item = db.components[idx];
  const prevQty = item.quantity;
  let newQty = prevQty;
  if (typeof options.set === "number" && Number.isFinite(options.set)) {
    newQty = Math.max(0, Math.round(options.set));
  } else if (typeof options.delta === "number" && Number.isFinite(options.delta)) {
    newQty = Math.max(0, prevQty + Math.round(options.delta));
  }

  const delta = newQty - prevQty;
  const now = new Date().toISOString();

  item.quantity = newQty;
  if (typeof options.location === "string") {
    item.location = options.location.trim();
  }
  item.updatedAt = now;

  const movement: StockMovement = {
    id: `mov-${crypto.randomUUID()}`,
    componentId: item.id,
    partNumber: item.partNumber,
    delta,
    previousQty: prevQty,
    newQty,
    reason: options.reason?.trim() || (delta >= 0 ? "Entrada manual" : "Saída manual"),
    source: options.source ?? "ui",
    createdAt: now,
  };

  db.movements.unshift(movement);
  if (db.movements.length > 500) {
    db.movements = db.movements.slice(0, 500);
  }

  await saveDb(db);
  return { item, movement };
}

export async function applyBulkLot(payload: {
  label: string;
  notes?: string;
  source?: string;
  items: BulkLotInputItem[];
}): Promise<{ lot: LotEntry; updated: ComponentItem[]; created: ComponentItem[] }> {
  const db = await loadDb();
  const now = new Date().toISOString();
  const lotId = `lot-${crypto.randomBytes(4).toString("hex")}`;
  const lotItems: LotEntryItem[] = [];
  const updated: ComponentItem[] = [];
  const created: ComponentItem[] = [];
  let totalUnits = 0;

  for (const input of payload.items) {
    const qty = Math.max(0, Math.round(Number(input.quantity) || 0));
    if (!input.partNumber?.trim() || qty === 0) continue;

    let comp = findBestMatch(db.components, input.partNumber);
    let wasCreated = false;

    if (!comp) {
      const cat: CategoryId = input.category ?? "other";
      const pn = input.partNumber.trim();
      const slug = pn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      comp = {
        id: `${cat}-${slug}-${crypto.randomBytes(2).toString("hex")}`,
        partNumber: pn,
        name: input.name?.trim() || pn,
        category: cat,
        subcategory: input.subcategory?.trim() || "Lote importado",
        quantity: 0,
        minStock: 2,
        unit: "un",
        package: input.package?.trim() || "PTH",
        location: input.location?.trim() || "",
        specs: input.specs?.trim() || "",
        imageUrl: input.imageUrl?.trim() || defaultImageForCategory(cat, input.package),
        datasheetUrl:
          input.datasheetUrl?.trim() ||
          `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(pn)}`,
        notes: input.notes?.trim() || "",
        tags: [cat, pn.toLowerCase(), "lote"],
        createdAt: now,
        updatedAt: now,
      };
      db.components.unshift(comp);
      created.push(comp);
      wasCreated = true;
    }

    const prevQty = comp.quantity;
    comp.quantity += qty;
    if (input.location?.trim()) {
      comp.location = input.location.trim();
    }
    if (input.notes?.trim()) {
      comp.notes = comp.notes ? `${comp.notes}\n${input.notes.trim()}` : input.notes.trim();
    }
    comp.updatedAt = now;

    if (!wasCreated) updated.push(comp);
    totalUnits += qty;

    db.movements.unshift({
      id: `mov-${crypto.randomUUID()}`,
      componentId: comp.id,
      partNumber: comp.partNumber,
      delta: qty,
      previousQty: prevQty,
      newQty: comp.quantity,
      reason: `Lote: ${payload.label}`,
      lotId,
      source: "lot",
      createdAt: now,
    });

    lotItems.push({
      componentId: comp.id,
      partNumber: comp.partNumber,
      quantityAdded: qty,
      location: input.location?.trim() || comp.location || undefined,
      created: wasCreated,
    });
  }

  const lot: LotEntry = {
    id: lotId,
    label: payload.label.trim() || `Lote ${now.slice(0, 10)}`,
    notes: payload.notes?.trim(),
    source: payload.source?.trim() || "api",
    totalUnits,
    items: lotItems,
    createdAt: now,
  };

  db.lots.unshift(lot);
  await saveDb(db);
  return { lot, updated, created };
}
