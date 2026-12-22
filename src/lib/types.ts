export type CategoryId =
  | "cmos-4000"
  | "logic-74xx"
  | "analog-ic"
  | "memory-cpu"
  | "diode"
  | "resistor"
  | "capacitor"
  | "other";

export interface ComponentItem {
  id: string;
  partNumber: string;
  name: string;
  category: CategoryId;
  subcategory: string;
  subsubcategory?: string;
  quantity: number;
  minStock: number;
  unit: string;
  package: string;
  location: string;
  specs: string;
  valueOhms?: number;
  valueFarads?: number;
  eiaCode?: string;
  imageUrl: string;
  datasheetUrl: string;
  notes?: string;
  tags: string[];
  updatedAt: string;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  componentId: string;
  partNumber: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: string;
  lotId?: string;
  source: "ui" | "api" | "lot" | "seed";
  createdAt: string;
}

export interface LotEntryItem {
  componentId: string;
  partNumber: string;
  quantityAdded: number;
  location?: string;
  created: boolean;
}

export interface LotEntry {
  id: string;
  label: string;
  notes?: string;
  source: string;
  totalUnits: number;
  items: LotEntryItem[];
  createdAt: string;
}

export interface InventoryDatabase {
  version: number;
  components: ComponentItem[];
  movements: StockMovement[];
  lots: LotEntry[];
  updatedAt: string;
}

export interface BulkLotInputItem {
  partNumber: string;
  quantity: number;
  name?: string;
  category?: CategoryId;
  subcategory?: string;
  package?: string;
  location?: string;
  specs?: string;
  imageUrl?: string;
  datasheetUrl?: string;
  notes?: string;
}

export interface ApiComponentListResponse {
  items: ComponentItem[];
  total: number;
  storage: "neon" | "local-json" | "tmp-json";
  summary: {
    totalComponents: number;
    totalUnits: number;
    inStockCount: number;
    outOfStockCount: number;
    byCategory: Record<CategoryId, { count: number; units: number }>;
  };
}
