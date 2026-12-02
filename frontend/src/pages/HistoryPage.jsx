import { useState } from "react";
import { Download } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { download, exportListPath } from "@/lib/api";
import { Segmented } from "@/components/common/Segmented";
import { DeliveryList } from "@/components/history/DeliveryList";
import { PriceMemory } from "@/components/history/PriceMemory";

export default function HistoryPage() {
  const { t, lang } = useSettings();
  const [tab, setTab] = useState("deliveries");
  return (
    <div className="space-y-6">
      <div className="rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("history_title")}</h1>
          <p className="mt-2 text-slate-600">{t("history_sub")}</p>
        </div>
        <button type="button" onClick={() => download(exportListPath, "dostawy.csv", { lang })} data-testid="history-export-csv-btn"
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
          <Download className="h-4 w-4" /> {t("export_all")}
        </button>
      </div>
      <Segmented testId="history-tabs" value={tab} onChange={setTab}
        options={[{ value: "deliveries", label: t("tab_deliveries") }, { value: "prices", label: t("tab_prices") }]} />
      <section className="card-surface rise rise-1 overflow-hidden">
        {tab === "deliveries" ? <DeliveryList /> : <PriceMemory />}
      </section>
    </div>
  );
}
