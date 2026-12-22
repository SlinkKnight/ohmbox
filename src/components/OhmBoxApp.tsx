"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Sun,
  Moon,
  ExternalLink,
  LayoutGrid,
  List,
  Download,
  Terminal,
  X,
  Trash2,
  Package,
  Cpu,
  CircleDot,
  Copy,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import {
  ApiComponentListResponse,
  CategoryId,
  ComponentItem,
  StockMovement,
} from "@/lib/types";
import { ResistorBands } from "./ResistorBands";

interface Props {
  initialData: ApiComponentListResponse;
}

const CATEGORY_META: Array<{ id: CategoryId | "all"; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "cmos-4000", label: "CMOS Série 4000" },
  { id: "logic-74xx", label: "Lógica 74xx" },
  { id: "analog-ic", label: "CIs Analógicos" },
  { id: "memory-cpu", label: "Memórias & CPUs" },
  { id: "diode", label: "Diodos & DIAC" },
  { id: "capacitor", label: "Capacitores" },
  { id: "resistor", label: "Resistores E12" },
  { id: "other", label: "Diversos" },
];

function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#1B6B4A" />
      <rect x="10" y="10" width="44" height="44" rx="8" stroke="#F6F5F1" strokeWidth="3.2" />
      <path d="M10 32H21.5M42.5 32H54" stroke="#F6F5F1" strokeWidth="3.2" strokeLinecap="round" />
      <path
        d="M25.5 42.5H19.8L21.6 38.8C19.5 36.6 18.2 33.5 18.2 30.2C18.2 23.6 23.9 18.5 32 18.5C40.1 18.5 45.8 23.6 45.8 30.2C45.8 33.5 44.5 36.6 42.4 38.8L44.2 42.5H38.5L36.8 38.6C39.2 36.8 40.5 33.9 40.5 30.6C40.5 26.3 37 23.2 32 23.2C27 23.2 23.5 26.3 23.5 30.6C23.5 33.9 24.8 36.8 27.2 38.6L25.5 42.5Z"
        fill="#F6F5F1"
      />
      <circle cx="44.5" cy="19.5" r="3" fill="#C4651A" />
      <rect x="18" y="52.5" width="7.5" height="3.2" rx="1.2" fill="#F6F5F1" />
      <rect x="38.5" y="52.5" width="7.5" height="3.2" rx="1.2" fill="#F6F5F1" />
    </svg>
  );
}

export function OhmBoxApp({ initialData }: Props) {
  const [items, setItems] = useState<ComponentItem[]>(initialData.items);
  const [summary, setSummary] = useState(initialData.summary);
  const [storage, setStorage] = useState(initialData.storage);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [subcategory, setSubcategory] = useState("all");
  const [subsubcategory, setSubsubcategory] = useState("all");
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "out" | "low">("in");
  const [sortBy, setSortBy] = useState<"default" | "part_asc" | "qty_desc" | "qty_asc">("default");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const [selected, setSelected] = useState<ComponentItem | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [editDraft, setEditDraft] = useState<Partial<ComponentItem>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [newTab, setNewTab] = useState<"single" | "bulk">("single");
  const [showApiModal, setShowApiModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [newForm, setNewForm] = useState({
    partNumber: "",
    name: "",
    category: "other" as CategoryId,
    subcategory: "",
    quantity: "0",
    minStock: "2",
    package: "DIP-8",
    location: "",
    specs: "",
    datasheetUrl: "",
    imageUrl: "",
  });

  const [bulkLabel, setBulkLabel] = useState("");
  const [bulkJson, setBulkJson] = useState(
    JSON.stringify(
      [
        { partNumber: "CD4017", quantity: 5, location: "Gaveta A1" },
        { partNumber: "CD4093", quantity: 10, location: "Gaveta A2" },
        { partNumber: "R-10kΩ", quantity: 50, location: "Gaveta R1" },
      ],
      null,
      2
    )
  );

  const searchRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") {
      setTheme(current);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        setSelected(null);
        setShowNewModal(false);
        setShowApiModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ohmbox-theme", next);
    } catch {
      // ignore storage errors
    }
  };

  const refreshAll = async () => {
    const res = await fetch("/api/components", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as ApiComponentListResponse;
    setItems(data.items);
    setSummary(data.summary);
    setStorage(data.storage);
  };

  const subcategoryEntries = useMemo(() => {
    if (category === "all") return [];
    const counts = new Map<string, number>();
    for (const i of items) {
      if (i.category === category && i.subcategory) {
        counts.set(i.subcategory, (counts.get(i.subcategory) ?? 0) + (i.quantity > 0 ? i.quantity : 0));
      }
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }, [items, category]);

  const subsubcategoryEntries = useMemo(() => {
    if (category === "all" || subcategory === "all") return [];
    const counts = new Map<string, number>();
    for (const i of items) {
      if (i.category === category && i.subcategory === subcategory && i.subsubcategory) {
        counts.set(i.subsubcategory, (counts.get(i.subsubcategory) ?? 0) + (i.quantity > 0 ? i.quantity : 0));
      }
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }, [items, category, subcategory]);

  useEffect(() => {
    if (subcategory !== "all" && !subcategoryEntries.some(([name]) => name === subcategory)) {
      setSubcategory("all");
      setSubsubcategory("all");
    }
  }, [subcategoryEntries, subcategory]);

  useEffect(() => {
    if (subsubcategory !== "all" && !subsubcategoryEntries.some(([name]) => name === subsubcategory)) {
      setSubsubcategory("all");
    }
  }, [subsubcategoryEntries, subsubcategory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.slice();
    if (category !== "all") list = list.filter((i) => i.category === category);
    if (subcategory !== "all") list = list.filter((i) => i.subcategory === subcategory);
    if (subsubcategory !== "all") list = list.filter((i) => i.subsubcategory === subsubcategory);
    if (stockFilter === "in") list = list.filter((i) => i.quantity > 0);
    else if (stockFilter === "out") list = list.filter((i) => i.quantity === 0);
    else if (stockFilter === "low") list = list.filter((i) => i.quantity > 0 && i.quantity <= i.minStock);

    if (q) {
      list = list.filter((i) =>
        [
          i.partNumber,
          i.name,
          i.subcategory,
          i.subsubcategory ?? "",
          i.package,
          i.location,
          i.specs,
          i.eiaCode ?? "",
          ...(i.tags ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    if (sortBy === "part_asc") {
      list.sort((a, b) => a.partNumber.localeCompare(b.partNumber, "pt-BR", { numeric: true }));
    } else if (sortBy === "qty_desc") {
      list.sort((a, b) => b.quantity - a.quantity || a.partNumber.localeCompare(b.partNumber));
    } else if (sortBy === "qty_asc") {
      list.sort((a, b) => a.quantity - b.quantity || a.partNumber.localeCompare(b.partNumber));
    }

    return list;
  }, [items, category, subcategory, subsubcategory, stockFilter, query, sortBy]);

  const openDetails = async (item: ComponentItem) => {
    setSelected(item);
    setEditDraft(item);
    setMovements([]);
    try {
      const res = await fetch(`/api/components/${item.id}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSelected(data.item);
        setEditDraft(data.item);
        setMovements(data.movements ?? []);
      }
    } catch {
      // keep local copy
    }
  };

  const adjustStock = async (item: ComponentItem, payload: { delta?: number; set?: number; reason?: string }) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/components/${item.id}/stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, source: "ui" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Erro ao atualizar estoque");
        return;
      }
      const data = await res.json();
      const updated = data.item as ComponentItem;
      setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      if (selected?.id === updated.id) {
        setSelected(updated);
        setEditDraft((prev) => ({ ...prev, quantity: updated.quantity }));
        if (data.movement) {
          setMovements((prev) => [data.movement, ...prev]);
        }
      }
      await refreshAll();
    } finally {
      setBusyId(null);
    }
  };

  const saveEdit = async () => {
    if (!selected) return;
    setBusyId(selected.id);
    try {
      const res = await fetch(`/api/components/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editDraft.name,
          package: editDraft.package,
          location: editDraft.location,
          minStock: Number(editDraft.minStock ?? 0),
          specs: editDraft.specs,
          datasheetUrl: editDraft.datasheetUrl,
          imageUrl: editDraft.imageUrl,
          notes: editDraft.notes,
        }),
      });
      if (!res.ok) {
        showToast("Erro ao salvar alterações");
        return;
      }
      await refreshAll();
      setSelected(null);
      showToast(`${selected.partNumber} atualizado`);
    } finally {
      setBusyId(null);
    }
  };

  const deleteSelected = async () => {
    if (!selected) return;
    if (!window.confirm(`Remover ${selected.partNumber} do catálogo?`)) return;
    const res = await fetch(`/api/components/${selected.id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAll();
      showToast(`${selected.partNumber} removido`);
      setSelected(null);
    } else {
      showToast("Erro ao remover item");
    }
  };

  const submitNewSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.partNumber.trim()) return;
    const res = await fetch("/api/components", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newForm,
        quantity: Number(newForm.quantity || 0),
        minStock: Number(newForm.minStock || 2),
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Erro ao cadastrar");
      return;
    }
    await refreshAll();
    setShowNewModal(false);
    setNewForm({
      partNumber: "",
      name: "",
      category: "other",
      subcategory: "",
      quantity: "0",
      minStock: "2",
      package: "DIP-8",
      location: "",
      specs: "",
      datasheetUrl: "",
      imageUrl: "",
    });
    showToast("Componente adicionado ao OhmBox");
  };

  const submitBulkLot = async () => {
    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed)) {
        showToast("O JSON precisa ser um array de itens");
        return;
      }
      const res = await fetch("/api/lots/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: bulkLabel.trim() || `Lote manual ${new Date().toLocaleDateString("pt-BR")}`,
          source: "ui",
          items: parsed,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Erro ao importar lote");
        return;
      }
      const data = await res.json();
      await refreshAll();
      setShowNewModal(false);
      showToast(`Lote registrado: +${data.lot.totalUnits} un. (${data.lot.items.length} itens)`);
    } catch {
      showToast("JSON inválido — revise a sintaxe");
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    });
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "https://ohmbox.vercel.app";
  const curlExample = `curl -X POST ${origin}/api/lots/bulk \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer SEU_OHMBOX_API_KEY" \\
  -d '{
    "label": "Lote foto bancada",
    "items": [
      { "partNumber": "CD4017", "quantity": 10, "location": "A1" },
      { "partNumber": "R-10kΩ", "quantity": 50, "location": "R2" },
      { "partNumber": "104", "quantity": 25, "location": "C1" }
    ]
  }'`;

  const qtyClass = (item: ComponentItem) => {
    if (item.quantity === 0) return "step-qty zero";
    if (item.quantity <= item.minStock) return "step-qty low";
    return "step-qty stocked";
  };

  const categoryCount = (id: CategoryId | "all") => {
    if (id === "all") return summary.totalUnits;
    return summary.byCategory[id]?.units ?? 0;
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <BrandMark />
            <div className="brand-text">
              <span className="brand-name">OhmBox</span>
              <span className="brand-sub">Estoque de bancada</span>
            </div>
          </div>

          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              ref={searchRef}
              id="ohmbox-search"
              type="search"
              className="search-input"
              placeholder={
                stockFilter === "all"
                  ? "Buscar em todos: código, valor, gaveta..."
                  : stockFilter === "out"
                  ? "Buscar zerados: código, valor, gaveta..."
                  : "Buscar em estoque: código, valor, gaveta..."
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="search-kbd">/</span>
          </div>

          <div className="topbar-actions">
            <button
              id="btn-open-api"
              type="button"
              className="btn hide-mobile"
              onClick={() => setShowApiModal(true)}
            >
              <Terminal size={14} />
              API
            </button>
            <a
              id="btn-export-csv"
              className="btn hide-mobile"
              href="/api/export?format=csv"
              download
            >
              <Download size={14} />
              CSV
            </a>
            <button
              id="btn-theme-toggle"
              type="button"
              className="btn btn-icon"
              onClick={toggleTheme}
              title={theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"}
              aria-label={theme === "light" ? "Ativar tema escuro" : "Ativar tema claro"}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              id="btn-new-item"
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setNewTab("single");
                setShowNewModal(true);
              }}
            >
              <Plus size={15} />
              Adicionar
            </button>
          </div>
        </div>
      </header>

      <div className="shell">
        <aside className="sidebar">
          <div className="side-section">
            <div className="side-label">Categorias</div>
            <nav className="cat-list" aria-label="Categorias">
              {CATEGORY_META.map((cat) => {
                const isActive = category === cat.id;
                const showNested = isActive && cat.id !== "all" && subcategoryEntries.length > 1;
                return (
                  <div key={cat.id} className="cat-group">
                    <button
                      type="button"
                      className={`cat-item ${isActive ? "active" : ""}`}
                      onClick={() => {
                        setCategory(cat.id);
                        setSubcategory("all");
                        setSubsubcategory("all");
                      }}
                    >
                      <span>{cat.label}</span>
                      <span className="cat-count">{categoryCount(cat.id)}</span>
                    </button>

                    {showNested && (
                      <div className="subcat-list" aria-label={`Subcategorias de ${cat.label}`}>
                        <button
                          type="button"
                          className={`subcat-item ${subcategory === "all" ? "active" : ""}`}
                          onClick={() => {
                            setSubcategory("all");
                            setSubsubcategory("all");
                          }}
                        >
                          <span>Todas</span>
                          <span className="subcat-count">{categoryCount(cat.id)}</span>
                        </button>
                        {subcategoryEntries.map(([subName, subCount]) => {
                          const isSubActive = subcategory === subName;
                          const showSubSub = isSubActive && subsubcategoryEntries.length > 1;
                          return (
                            <div key={subName} className="subcat-group">
                              <button
                                type="button"
                                className={`subcat-item ${isSubActive ? "active" : ""}`}
                                onClick={() => {
                                  setSubcategory(subName);
                                  setSubsubcategory("all");
                                }}
                              >
                                <span>{subName}</span>
                                <span className="subcat-count">{subCount}</span>
                              </button>

                              {showSubSub && (
                                <div className="subsubcat-list" aria-label={`Funções de ${subName}`}>
                                  <button
                                    type="button"
                                    className={`subsubcat-item ${subsubcategory === "all" ? "active" : ""}`}
                                    onClick={() => setSubsubcategory("all")}
                                  >
                                    <span>Todas</span>
                                    <span className="subsubcat-count">{subCount}</span>
                                  </button>
                                  {subsubcategoryEntries.map(([ssName, ssCount]) => (
                                    <button
                                      key={ssName}
                                      type="button"
                                      className={`subsubcat-item ${subsubcategory === ssName ? "active" : ""}`}
                                      onClick={() => setSubsubcategory(ssName)}
                                    >
                                      <span>{ssName}</span>
                                      <span className="subsubcat-count">{ssCount}</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {category !== "all" && subcategoryEntries.length > 1 && (
              <div className="mobile-subcats" aria-label="Subcategorias">
                <button
                  type="button"
                  className={`subcat-item ${subcategory === "all" ? "active" : ""}`}
                  onClick={() => {
                    setSubcategory("all");
                    setSubsubcategory("all");
                  }}
                >
                  <span>Todas</span>
                </button>
                {subcategoryEntries.map(([subName, subCount]) => (
                  <button
                    key={subName}
                    type="button"
                    className={`subcat-item ${subcategory === subName ? "active" : ""}`}
                    onClick={() => {
                      setSubcategory(subName);
                      setSubsubcategory("all");
                    }}
                  >
                    <span>{subName}</span>
                    <span className="subcat-count">{subCount}</span>
                  </button>
                ))}
              </div>
            )}

            {category !== "all" && subcategory !== "all" && subsubcategoryEntries.length > 1 && (
              <div className="mobile-subcats" aria-label="Funções">
                <button
                  type="button"
                  className={`subcat-item ${subsubcategory === "all" ? "active" : ""}`}
                  onClick={() => setSubsubcategory("all")}
                >
                  <span>Todas funções</span>
                </button>
                {subsubcategoryEntries.map(([ssName, ssCount]) => (
                  <button
                    key={ssName}
                    type="button"
                    className={`subcat-item ${subsubcategory === ssName ? "active" : ""}`}
                    onClick={() => setSubsubcategory(ssName)}
                  >
                    <span>{ssName}</span>
                    <span className="subcat-count">{ssCount}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {storage !== "neon" && (
            <div className="side-section storage-note">
              <div className="storage-line">
                <span className="dot dot-warn" />
                <span>
                  {storage === "tmp-json"
                    ? "Banco desconectado"
                    : "Banco JSON local"}
                </span>
              </div>
              <span>
                {storage === "tmp-json"
                  ? "Conecte DATABASE_URL (Neon) na Vercel para persistência permanente."
                  : "Salvo em data/inventory.json."}
              </span>
            </div>
          )}
        </aside>

        <main className="main">
          <section className="stats-strip" aria-label="Resumo do estoque">
            <div className="stat-cell">
              <span className="stat-label">Catalogados</span>
              <span className="stat-value">{summary.totalComponents}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Total de unidades</span>
              <span className="stat-value accent">{summary.totalUnits}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Em estoque</span>
              <span className="stat-value">{summary.inStockCount}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Zerados (0 un)</span>
              <span className="stat-value warn">{summary.outOfStockCount}</span>
            </div>
          </section>

          <div className="toolbar">
            <div className="seg-group" role="group" aria-label="Filtro de estoque">
              {(
                [
                  ["in", "Em estoque"],
                  ["all", "Todos"],
                  ["out", "Zerados"],
                  ["low", "Baixo"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${stockFilter === id ? "active" : ""}`}
                  onClick={() => setStockFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              className="select"
              aria-label="Ordenação"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="default">Ordem do catálogo</option>
              <option value="part_asc">Código (A–Z)</option>
              <option value="qty_desc">Maior estoque</option>
              <option value="qty_asc">Menor estoque</option>
            </select>

            <div className="toolbar-right">
              <span className="result-meta">{filtered.length} itens</span>
              <div className="seg-group" role="group" aria-label="Visualização">
                <button
                  type="button"
                  className={`seg-btn ${viewMode === "grid" ? "active" : ""}`}
                  onClick={() => setViewMode("grid")}
                  title="Visualização em grade"
                  aria-label="Visualização em grade"
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  className={`seg-btn ${viewMode === "table" ? "active" : ""}`}
                  onClick={() => setViewMode("table")}
                  title="Visualização em tabela"
                  aria-label="Visualização em tabela"
                >
                  <List size={14} />
                </button>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <SlidersHorizontal size={24} />
              <div>Nenhum componente encontrado com esses filtros.</div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setSubcategory("all");
                  setSubsubcategory("all");
                  setStockFilter("all");
                }}
              >
                Limpar filtros
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <section className="grid" aria-label="Lista de componentes">
              {filtered.map((item) => (
                <article key={item.id} className="card">
                  <button
                    type="button"
                    className="card-photo-btn"
                    onClick={() => openDetails(item)}
                    aria-label={`Ver detalhes de ${item.partNumber}`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="card-photo"
                      loading="lazy"
                    />
                    <span className="card-pkg-tag">{item.package}</span>
                  </button>

                  <div className="card-body">
                    <div className="card-head">
                      <button
                        type="button"
                        className="card-part"
                        onClick={() => openDetails(item)}
                      >
                        {item.partNumber}
                      </button>
                      <span className="card-sub">{item.subcategory}</span>
                    </div>

                    <p className="card-name">{item.name}</p>

                    <div className="card-meta-row">
                      {item.category === "resistor" ? (
                        <ResistorBands ohms={item.valueOhms} />
                      ) : (
                        <span>{item.specs.split("·")[0]?.trim() || item.unit}</span>
                      )}
                      {item.location ? (
                        <span className="loc-pill">{item.location}</span>
                      ) : (
                        <span>sem gaveta</span>
                      )}
                    </div>

                    <div className="card-footer">
                      <div className="stepper">
                        <button
                          type="button"
                          className="step-btn"
                          disabled={item.quantity === 0 || busyId === item.id}
                          onClick={() => adjustStock(item, { delta: -1 })}
                          aria-label={`Remover 1 ${item.partNumber}`}
                        >
                          <Minus size={13} />
                        </button>
                        <span className={qtyClass(item)}>
                          {item.quantity} <small style={{ fontWeight: 400 }}>{item.unit}</small>
                        </span>
                        <button
                          type="button"
                          className="step-btn"
                          disabled={busyId === item.id}
                          onClick={() => adjustStock(item, { delta: 1 })}
                          aria-label={`Adicionar 1 ${item.partNumber}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <a
                        className="ds-link"
                        href={item.datasheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Abrir datasheet de ${item.partNumber}`}
                      >
                        Datasheet
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Subcat. / Faixas</th>
                    <th>Encaps.</th>
                    <th>Gaveta</th>
                    <th>Estoque</th>
                    <th>Datasheet</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <img src={item.imageUrl} alt={item.name} className="row-thumb" loading="lazy" />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="card-part"
                          onClick={() => openDetails(item)}
                        >
                          {item.partNumber}
                        </button>
                      </td>
                      <td style={{ maxWidth: 280 }}>{item.name}</td>
                      <td>
                        {item.category === "resistor" ? (
                          <ResistorBands ohms={item.valueOhms} />
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: 12 }}>{item.subcategory}</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>{item.package}</td>
                      <td>
                        {item.location ? (
                          <span className="loc-pill">{item.location}</span>
                        ) : (
                          <span style={{ color: "var(--text-faint)" }}>—</span>
                        )}
                      </td>
                      <td>
                        <div className="stepper">
                          <button
                            type="button"
                            className="step-btn"
                            disabled={item.quantity === 0 || busyId === item.id}
                            onClick={() => adjustStock(item, { delta: -1 })}
                            aria-label={`Remover 1 ${item.partNumber}`}
                          >
                            <Minus size={12} />
                          </button>
                          <span className={qtyClass(item)}>{item.quantity}</span>
                          <button
                            type="button"
                            className="step-btn"
                            disabled={busyId === item.id}
                            onClick={() => adjustStock(item, { delta: 1 })}
                            aria-label={`Adicionar 1 ${item.partNumber}`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <a
                          className="ds-link"
                          href={item.datasheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          PDF <ExternalLink size={12} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Component Detail Drawer */}
      {selected && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${selected.partNumber}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="drawer">
            <div className="panel-head">
              <div>
                <h2 className="panel-title mono">{selected.partNumber}</h2>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {selected.subcategory} · {selected.package}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-icon"
                onClick={() => setSelected(null)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="panel-body">
              <img src={selected.imageUrl} alt={selected.name} className="drawer-photo" />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                }}
              >
                <div>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Estoque atual</div>
                  <div className="mono" style={{ fontSize: 22, fontWeight: 600 }}>
                    {selected.quantity} <span style={{ fontSize: 13 }}>{selected.unit}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={selected.quantity === 0 || busyId === selected.id}
                    onClick={() => adjustStock(selected, { delta: -1 })}
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busyId === selected.id}
                    onClick={() => adjustStock(selected, { delta: 1 })}
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busyId === selected.id}
                    onClick={() => adjustStock(selected, { delta: 10, reason: "Entrada rápida +10" })}
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={busyId === selected.id}
                    onClick={() => adjustStock(selected, { delta: 50, reason: "Entrada rápida +50" })}
                  >
                    +50
                  </button>
                </div>
              </div>

              {selected.category === "resistor" && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Código de cores (±5%)</span>
                  <ResistorBands ohms={selected.valueOhms} />
                </div>
              )}

              <div className="field">
                <label htmlFor="edit-name">Nome / Função</label>
                <input
                  id="edit-name"
                  className="input"
                  value={editDraft.name ?? ""}
                  onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                />
              </div>

              <div className="field-grid">
                <div className="field">
                  <label htmlFor="edit-location">Gaveta / Localização</label>
                  <input
                    id="edit-location"
                    className="input"
                    placeholder="Ex: Caixa A · G03"
                    value={editDraft.location ?? ""}
                    onChange={(e) => setEditDraft({ ...editDraft, location: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-pkg">Encapsulamento</label>
                  <input
                    id="edit-pkg"
                    className="input"
                    value={editDraft.package ?? ""}
                    onChange={(e) => setEditDraft({ ...editDraft, package: e.target.value })}
                  />
                </div>
              </div>

              <div className="field-grid">
                <div className="field">
                  <label htmlFor="edit-min">Estoque mínimo</label>
                  <input
                    id="edit-min"
                    type="number"
                    min={0}
                    className="input"
                    value={editDraft.minStock ?? 0}
                    onChange={(e) => setEditDraft({ ...editDraft, minStock: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-specs">Especificações</label>
                  <input
                    id="edit-specs"
                    className="input"
                    value={editDraft.specs ?? ""}
                    onChange={(e) => setEditDraft({ ...editDraft, specs: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="edit-ds">Link do Datasheet</label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    id="edit-ds"
                    className="input"
                    value={editDraft.datasheetUrl ?? ""}
                    onChange={(e) => setEditDraft({ ...editDraft, datasheetUrl: e.target.value })}
                  />
                  <a
                    className="btn btn-icon"
                    href={editDraft.datasheetUrl || selected.datasheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir datasheet"
                  >
                    <ExternalLink size={15} />
                  </a>
                </div>
              </div>

              <div className="field">
                <label htmlFor="edit-notes">Notas de bancada</label>
                <textarea
                  id="edit-notes"
                  className="textarea"
                  placeholder="Ex: Lote Texas Instruments, comprado na Mouser..."
                  value={editDraft.notes ?? ""}
                  onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                />
              </div>

              {movements.length > 0 && (
                <div className="field">
                  <label>Histórico recente</label>
                  <div className="mov-list">
                    {movements.slice(0, 6).map((m) => (
                      <div key={m.id} className="mov-item">
                        <span>{m.reason}</span>
                        <span
                          className="mono"
                          style={{
                            color: m.delta >= 0 ? "var(--accent)" : "var(--warn)",
                            fontWeight: 600,
                          }}
                        >
                          {m.delta >= 0 ? `+${m.delta}` : m.delta} ({m.newQty})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="panel-foot">
              <button type="button" className="btn btn-danger btn-sm" onClick={deleteSelected}>
                <Trash2 size={13} />
                Excluir
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn" onClick={() => setSelected(null)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busyId === selected.id}
                  onClick={saveEdit}
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Component / Bulk Lot Modal */}
      {showNewModal && (
        <div
          className="overlay overlay-center"
          role="dialog"
          aria-modal="true"
          aria-label="Adicionar ao estoque"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewModal(false);
          }}
        >
          <div className="modal">
            <div className="panel-head">
              <h2 className="panel-title">Adicionar ao OhmBox</h2>
              <button
                type="button"
                className="btn btn-icon"
                onClick={() => setShowNewModal(false)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="panel-body">
              <div className="seg-group" style={{ alignSelf: "flex-start" }}>
                <button
                  type="button"
                  className={`seg-btn ${newTab === "single" ? "active" : ""}`}
                  onClick={() => setNewTab("single")}
                >
                  <Cpu size={13} />
                  Componente único
                </button>
                <button
                  type="button"
                  className={`seg-btn ${newTab === "bulk" ? "active" : ""}`}
                  onClick={() => setNewTab("bulk")}
                >
                  <Package size={13} />
                  Importar lote (JSON)
                </button>
              </div>

              {newTab === "single" ? (
                <form id="form-new-single" onSubmit={submitNewSingle} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div className="field-grid">
                    <div className="field">
                      <label htmlFor="new-part">Código *</label>
                      <input
                        id="new-part"
                        className="input"
                        required
                        placeholder="Ex: NE555P"
                        value={newForm.partNumber}
                        onChange={(e) => setNewForm({ ...newForm, partNumber: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="new-cat">Categoria</label>
                      <select
                        id="new-cat"
                        className="input"
                        value={newForm.category}
                        onChange={(e) => setNewForm({ ...newForm, category: e.target.value as CategoryId })}
                      >
                        <option value="cmos-4000">CMOS Série 4000</option>
                        <option value="logic-74xx">Lógica 74xx</option>
                        <option value="analog-ic">CIs Analógicos</option>
                        <option value="memory-cpu">Memórias & CPUs</option>
                        <option value="diode">Diodos & DIAC</option>
                        <option value="capacitor">Capacitores</option>
                        <option value="resistor">Resistores E12</option>
                        <option value="other">Diversos</option>
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="new-name">Descrição</label>
                    <input
                      id="new-name"
                      className="input"
                      placeholder="Ex: Temporizador analógico clássico"
                      value={newForm.name}
                      onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                    />
                  </div>
                  <div className="field-grid">
                    <div className="field">
                      <label htmlFor="new-qty">Quantidade inicial</label>
                      <input
                        id="new-qty"
                        type="number"
                        min={0}
                        className="input"
                        value={newForm.quantity}
                        onChange={(e) => setNewForm({ ...newForm, quantity: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="new-loc">Gaveta</label>
                      <input
                        id="new-loc"
                        className="input"
                        placeholder="Ex: B2"
                        value={newForm.location}
                        onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field-grid">
                    <div className="field">
                      <label htmlFor="new-pkg">Encapsulamento</label>
                      <input
                        id="new-pkg"
                        className="input"
                        value={newForm.package}
                        onChange={(e) => setNewForm({ ...newForm, package: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="new-specs">Especificações</label>
                      <input
                        id="new-specs"
                        className="input"
                        placeholder="Ex: 4.5V–16V"
                        value={newForm.specs}
                        onChange={(e) => setNewForm({ ...newForm, specs: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="new-ds">URL do Datasheet (opcional)</label>
                    <input
                      id="new-ds"
                      className="input"
                      placeholder="Se vazio, gera busca no AllDatasheet"
                      value={newForm.datasheetUrl}
                      onChange={(e) => setNewForm({ ...newForm, datasheetUrl: e.target.value })}
                    />
                  </div>
                </form>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div className="field">
                    <label htmlFor="bulk-label">Identificação do lote</label>
                    <input
                      id="bulk-label"
                      className="input"
                      placeholder="Ex: Compra Mercado Livre dez/2026"
                      value={bulkLabel}
                      onChange={(e) => setBulkLabel(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="bulk-json">Itens JSON (faz match automático com o catálogo)</label>
                    <textarea
                      id="bulk-json"
                      className="textarea"
                      style={{ minHeight: 180 }}
                      value={bulkJson}
                      onChange={(e) => setBulkJson(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="panel-foot">
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {newTab === "bulk" ? "Itens desconhecidos são criados automaticamente." : "Padrão 0 un. se deixar vazio."}
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn" onClick={() => setShowNewModal(false)}>
                  Cancelar
                </button>
                {newTab === "single" ? (
                  <button type="submit" form="form-new-single" className="btn btn-primary">
                    Cadastrar
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={submitBulkLot}>
                    Importar lote
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* API Docs Modal */}
      {showApiModal && (
        <div
          className="overlay overlay-center"
          role="dialog"
          aria-modal="true"
          aria-label="API do OhmBox"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowApiModal(false);
          }}
        >
          <div className="modal">
            <div className="panel-head">
              <h2 className="panel-title">API REST do OhmBox</h2>
              <button
                type="button"
                className="btn btn-icon"
                onClick={() => setShowApiModal(false)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>
            <div className="panel-body">
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 13 }}>
                Use esta API para registrar lotes lidos a partir de fotos. Quando a variável{" "}
                <code className="mono">OHMBOX_API_KEY</code> estiver configurada na Vercel, envie{" "}
                <code className="mono">Authorization: Bearer &lt;chave&gt;</code> nas rotas de escrita.
              </p>

              <div className="mov-list">
                {[
                  ["GET", "/api/components?q=&category=&stock=", "Listar e filtrar itens"],
                  ["POST", "/api/components", "Criar novo componente"],
                  ["POST", "/api/components/:id/stock", "Ajustar quantidade (delta / set)"],
                  ["POST", "/api/lots/bulk", "Entrada de lote em massa (match inteligente)"],
                  ["GET", "/api/lots", "Histórico de lotes e movimentações"],
                  ["GET", "/api/export?format=csv|json", "Exportar inventário"],
                ].map(([method, path, desc]) => (
                  <div key={path} className="mov-item" style={{ gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <CircleDot size={12} style={{ color: method === "POST" ? "var(--warn)" : "var(--accent)", flexShrink: 0 }} />
                      <code className="mono" style={{ fontWeight: 600 }}>{method}</code>
                      <code className="mono" style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {path}
                      </code>
                    </div>
                    <span style={{ color: "var(--text-muted)", fontSize: 11.5, whiteSpace: "nowrap" }}>{desc}</span>
                  </div>
                ))}
              </div>

              <div className="field">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <label>Exemplo de entrada de lote via foto</label>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => copyText("curl", curlExample)}
                  >
                    {copiedKey === "curl" ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKey === "curl" ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <pre className="code-block">{curlExample}</pre>
              </div>
            </div>
            <div className="panel-foot">
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Storage atual: <code className="mono">{storage}</code>
              </span>
              <button type="button" className="btn btn-primary" onClick={() => setShowApiModal(false)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
