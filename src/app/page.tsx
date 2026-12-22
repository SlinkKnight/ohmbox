import { buildSummary, getStorageBackend, loadDb } from "@/lib/store";
import { OhmBoxApp } from "@/components/OhmBoxApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await loadDb();
  const initialData = {
    items: db.components,
    total: db.components.length,
    storage: getStorageBackend(),
    summary: buildSummary(db.components),
  };

  return <OhmBoxApp initialData={initialData} />;
}
