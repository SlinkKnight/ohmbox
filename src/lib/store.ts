import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { neon } from "@neondatabase/serverless";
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

export type StorageBackend = "neon" | "local-json" | "tmp-json";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "inventory.json");
const TMP_DATA_FILE = path.join(os.tmpdir(), "ohmbox-inventory.json");

function getDatabaseUrl(): string | null {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.NEON_DATABASE_URL?.trim() ||
    null
  );
}

export function getStorageBackend(): StorageBackend {
  if (getDatabaseUrl()) return "neon";
  if (process.env.VERCEL === "1" || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return "tmp-json";
  }
  return "local-json";
}

function getJsonFilePath(): string {
  return getStorageBackend() === "tmp-json" ? TMP_DATA_FILE : LOCAL_DATA_FILE;
}

let neonSchemaReady = false;

async function ensureNeonTable() {
  const url = getDatabaseUrl()!;
  const sql = neon(url);
  if (!neonSchemaReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS ohmbox_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    neonSchemaReady = true;
  }
  return sql;
}

async function readNeonDb(): Promise<InventoryDatabase> {
  const sql = await ensureNeonTable();
  const rows = await sql`
    SELECT data FROM ohmbox_state WHERE id = 'main' LIMIT 1
  `;
  if (rows.length > 0 && rows[0].data && Array.isArray((rows[0].data as InventoryDatabase).components)) {
    return rows[0].data as InventoryDatabase;
  }
  const seed = createSeedDatabase();
  await writeNeonDb(seed);
  return seed;
}

async function writeNeonDb(db: InventoryDatabase): Promise<void> {
  const sql = await ensureNeonTable();
  await sql`
    INSERT INTO ohmbox_state (id, data, updated_at)
    VALUES ('main', ${JSON.stringify(db)}::jsonb, NOW())
    ON CONFLICT (id)
    DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
  `;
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
    fs.writeFileSync(TMP_DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  }
}

const SUBCATEGORY_TO_CATEGORY: Record<string, CategoryId> = {
  "TTL 74LS": "logic-74xx",
  "CMOS 74HC": "logic-74xx",
  "Amp. Operacionais": "analog-ic",
  Temporizadores: "analog-ic",
  "PLL & Áudio": "analog-ic",
  "Conversores A/D": "analog-ic",
  "Drivers & Motores": "analog-ic",
  Microprocessadores: "memory-cpu",
  "Memórias EPROM": "memory-cpu",
  "Memórias EEPROM": "memory-cpu",
  "Memórias SRAM": "memory-cpu",
  "Diodos Retificadores": "diode",
  "Diodos Schottky": "diode",
  "Diodos Zener": "diode",
  "Diodos de Sinal": "diode",
  DIAC: "diode",
};

const CMOS_SUBSUBCATEGORY_MAP: Record<string, string> = {
  // Portas Lógicas
  CD4000: "NOR",
  CD4001: "NOR",
  CD4002: "NOR",
  CD4025: "NOR",
  CD4078: "NOR",
  CD4011: "NAND",
  CD4012: "NAND",
  CD4023: "NAND",
  CD4068: "NAND",
  CD4073: "AND",
  CD4081: "AND",
  CD4082: "AND",
  CD4071: "OR",
  CD4072: "OR",
  CD4075: "OR",
  CD4030: "XOR / XNOR",
  CD4070: "XOR / XNOR",
  CD4077: "XOR / XNOR",
  CD4069: "Inversor (NOT)",
  CD4048: "AND-OR-Invert / Multi",
  CD4085: "AND-OR-Invert / Multi",
  CD4086: "AND-OR-Invert / Multi",
  // Contadores
  CD4017: "Johnson / Década",
  CD4022: "Johnson / Década",
  CD4020: "Binário Ripple",
  CD4024: "Binário Ripple",
  CD4040: "Binário Ripple",
  CD4060: "Binário Ripple",
  CD4029: "Síncrono / Up-Down",
  CD40160: "Síncrono / Up-Down",
  CD40161: "Síncrono / Up-Down",
  CD40162: "Síncrono / Up-Down",
  CD40163: "Síncrono / Up-Down",
  CD40192: "Síncrono / Up-Down",
  CD40193: "Síncrono / Up-Down",
  CD4516: "Síncrono / Up-Down",
  CD4518: "Síncrono / Up-Down",
  CD4520: "Síncrono / Up-Down",
  CD4026: "7 Segmentos",
  CD4033: "7 Segmentos",
  CD40110: "7 Segmentos",
  CD4018: "Programável ÷N",
  CD4059: "Programável ÷N",
  // Decodificadores
  CD4511: "7 Segmentos LED",
  CD4543: "7 Segmentos LED",
  CD4054: "Driver LCD",
  CD4055: "Driver LCD",
  CD4056: "Driver LCD",
  CD4028: "BCD / Linhas",
  CD4514: "BCD / Linhas",
  CD4515: "BCD / Linhas",
  CD4555: "BCD / Linhas",
  CD4556: "BCD / Linhas",
  CD40147: "Codificador Prioridade",
  CD4532: "Codificador Prioridade",
  // Chaves & Mux
  CD4051: "Mux / Demux Analógico",
  CD4052: "Mux / Demux Analógico",
  CD4053: "Mux / Demux Analógico",
  CD4067: "Mux / Demux Analógico",
  CD4097: "Mux / Demux Analógico",
  MC14067BCP: "Mux / Demux Analógico",
  CD4016: "Chave Bilateral",
  CD4066: "Chave Bilateral",
  CD4019: "Seletor Lógico",
  // Registradores
  CD4014: "Deslocamento (Shift)",
  CD4015: "Deslocamento (Shift)",
  CD4021: "Deslocamento (Shift)",
  CD4031: "Deslocamento (Shift)",
  CD4035: "Deslocamento (Shift)",
  CD4094: "Deslocamento (Shift)",
  CD4034: "Bidirecional / Universal",
  CD40194: "Bidirecional / Universal",
  CD4076: "Tipo D",
  // Arrays & Buffers
  CD4009: "Buffer Inversor",
  CD4049: "Buffer Inversor",
  CD4010: "Buffer Não-Inversor",
  CD4050: "Buffer Não-Inversor",
  CD4503: "Buffer Não-Inversor",
  CD4007: "Par CMOS / Driver",
  CD4041: "Par CMOS / Driver",
  CD40107: "Par CMOS / Driver",
  // Flip-Flops
  CD4013: "Flip-Flop D",
  CD40174: "Flip-Flop D",
  CD40175: "Flip-Flop D",
  CD4027: "Flip-Flop JK",
  CD4042: "Latch",
  CD4043: "Latch",
  CD4044: "Latch",
  CD4099: "Latch",
  // Osciladores & PLL
  CD4047: "Multivibrador",
  CD4098: "Multivibrador",
  CD4528: "Multivibrador",
  CD4538: "Multivibrador",
  CD4046: "PLL",
  CD4541: "Temporizador",
  // Aritmética
  CD4008: "Somador",
  CD4063: "Comparador",
  CD4585: "Comparador",
  CD4089: "Multiplicador",
  // Schmitt Trigger
  CD40106: "Inversor Schmitt",
  CD4584: "Inversor Schmitt",
  CD4093: "NAND Schmitt",
};

const LOGIC_74XX_MERGE_MAP: Record<
  string,
  { subcategory: string; subsubcategory: string; familyTags: string[] }
> = {
  SN74LS02N: { subcategory: "Portas Lógicas", subsubcategory: "NOR", familyTags: ["ttl", "74ls", "74xx"] },
  SN74HC02N: { subcategory: "Portas Lógicas", subsubcategory: "NOR", familyTags: ["cmos", "74hc", "74xx"] },
  SN74LS08: { subcategory: "Portas Lógicas", subsubcategory: "AND", familyTags: ["ttl", "74ls", "74xx"] },
  MC74HC04N: { subcategory: "Portas Lógicas", subsubcategory: "Inversor (NOT)", familyTags: ["cmos", "74hc", "74xx"] },
  SN74LS164N: { subcategory: "Registradores", subsubcategory: "Deslocamento (Shift)", familyTags: ["ttl", "74ls", "74xx"] },
  SN74LS138: { subcategory: "Decodificadores", subsubcategory: "BCD / Linhas", familyTags: ["ttl", "74ls", "74xx"] },
  SN74LS245: { subcategory: "Arrays & Buffers", subsubcategory: "Buffer Não-Inversor", familyTags: ["ttl", "74ls", "74xx"] },
  SN74HC273: { subcategory: "Flip-Flops", subsubcategory: "Flip-Flop D", familyTags: ["cmos", "74hc", "74xx"] },
};

function migrateCategoriesIfNeeded(db: InventoryDatabase): boolean {
  let changed = false;
  for (const item of db.components) {
    const target = SUBCATEGORY_TO_CATEGORY[item.subcategory];
    if (target && item.category === "other") {
      item.category = target;
      changed = true;
    }
    const subsub = CMOS_SUBSUBCATEGORY_MAP[item.partNumber];
    if (subsub && item.subsubcategory !== subsub) {
      item.subsubcategory = subsub;
      changed = true;
    }
    const merge74 = LOGIC_74XX_MERGE_MAP[item.partNumber];
    if (merge74) {
      if (item.category !== "cmos-4000") {
        item.category = "cmos-4000";
        changed = true;
      }
      if (item.subcategory !== merge74.subcategory) {
        item.subcategory = merge74.subcategory;
        changed = true;
      }
      if (item.subsubcategory !== merge74.subsubcategory) {
        item.subsubcategory = merge74.subsubcategory;
        changed = true;
      }
      const existingTags = new Set(item.tags ?? []);
      for (const t of merge74.familyTags) {
        if (!existingTags.has(t)) {
          existingTags.add(t);
          changed = true;
        }
      }
      item.tags = Array.from(existingTags);
    } else if (item.category === "logic-74xx") {
      item.category = "cmos-4000";
      changed = true;
    }
  }
  if ((db.version ?? 1) < 4) {
    db.version = 4;
    changed = true;
  }
  return changed;
}

export async function loadDb(): Promise<InventoryDatabase> {
  const db = getDatabaseUrl() ? await readNeonDb() : readLocalDb();
  if (migrateCategoriesIfNeeded(db)) {
    await saveDb(db);
  }
  return db;
}

export async function saveDb(db: InventoryDatabase): Promise<void> {
  db.updatedAt = new Date().toISOString();
  if (getDatabaseUrl()) {
    await writeNeonDb(db);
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
  if (category === "diode") return "/images/diode-rectifier.svg";
  if (category === "memory-cpu") return "/images/cmos-dip24.jpg";
  if (pkg?.toUpperCase().includes("24") || pkg?.toUpperCase().includes("40") || pkg?.toUpperCase().includes("20")) {
    return "/images/cmos-dip24.jpg";
  }
  if (pkg?.toUpperCase().includes("14") || pkg?.toUpperCase().includes("8")) return "/images/cmos-dip14.jpg";
  return "/images/cmos-dip16.jpg";
}

export function buildSummary(components: ComponentItem[]) {
  const byCategory: Record<CategoryId, { count: number; units: number }> = {
    "cmos-4000": { count: 0, units: 0 },
    "logic-74xx": { count: 0, units: 0 },
    "analog-ic": { count: 0, units: 0 },
    "memory-cpu": { count: 0, units: 0 },
    diode: { count: 0, units: 0 },
    resistor: { count: 0, units: 0 },
    capacitor: { count: 0, units: 0 },
    other: { count: 0, units: 0 },
  };
  let totalUnits = 0;
  let inStockCount = 0;
  for (const item of components) {
    const bucket = byCategory[item.category] ?? byCategory.other;
    bucket.count += 1;
    bucket.units += item.quantity;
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
