import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Plus } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useDelivery } from "@/hooks/useDelivery";
import { deleteDelivery } from "@/lib/api";
import { Segmented } from "@/components/common/Segmented";
import { DeliveryMeta } from "@/components/review/DeliveryMeta";
import { KpiCards } from "@/components/review/KpiCards";
import { FILTERS, FilterBar } from "@/components/review/FilterBar";
import { ItemsTable } from "@/components/review/ItemsTable";
import { ItemCards } from "@/components/review/ItemCards";
import { ErrorBanner, ProcessingState } from "@/components/review/StatusStates";
import { PriceChart } from "@/components/review/PriceChart";

const Settings = ({ hasBaseline }) => {
  const { t, tax, setTax, mode, setMode } = useSettings();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <div className="flex items-center gap-2">
        <span className="label-caps">{t("prices_in")}</span>
        <Segmented testId="tax-mode-toggle" value={tax} onChange={setTax}
          options={[{ value: "net", label: t("tax_net") }, { value: "gross", label: t("tax_gross") }]} />
      </div>
      {hasBaseline ? (
        <span data-testid="baseline-mode-note" className="text-xs font-medium text-slate-500">{t("baseline_mode_note")}</span>
      ) : (
        <div className="flex items-center gap-2">
          <span className="label-caps">{t("compare_with")}</span>
          <Segmented testId="supplier-mode-toggle" value={mode} onChange={setMode}
            options={[{ value: "same", label: t("mode_same") }, { value: "any", label: t("mode_any") }]} />
        </div>
      )}
    </div>
  );
};

export default function ReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, tax } = useSettings();
  const { result, notFound, updateDelivery, editItem, addItem, deleteItem } = useDelivery(id);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    if (!result) return [];
    const q = query.trim().toLowerCase();
    return result.items.filter(FILTERS[filter]).filter((r) => !q || r.name.toLowerCase().includes(q));
  }, [result, filter, query]);

  if (notFound) return <p data-testid="delivery-not-found" className="py-20 text-center text-slate-500">404</p>;
  if (!result) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;

  const { delivery, summary } = result;
  const remove = async () => {
    if (!window.confirm(t("delete_confirm"))) return;
    await deleteDelivery(id);
    navigate(delivery.is_demo ? "/" : "/history");
  };

  return (
    <div className="space-y-6">
      <DeliveryMeta delivery={delivery} onUpdate={(b) => updateDelivery(b)} onDelete={remove} />
      {delivery.status === "processing" ? (
        <ProcessingState />
      ) : (
        <>
          {delivery.error && <ErrorBanner code={delivery.error} />}
          <Settings hasBaseline={delivery.baselines.length > 0} />
          <KpiCards summary={summary} />
          <PriceChart rows={result.items} />
          <section className="card-surface overflow-hidden">
            <FilterBar filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} summary={summary} />
            <ItemsTable rows={rows} tax={tax} onEdit={editItem} onDelete={deleteItem} />
            <ItemCards rows={rows} onEdit={editItem} onDelete={deleteItem} />
            {rows.length === 0 && (
              <p data-testid="empty-items" className="p-10 text-center text-sm text-slate-500">
                {result.items.length ? t("empty_filter") : t("empty_items")}
              </p>
            )}
            <div className="flex flex-col gap-3 border-t border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <button type="button" data-testid="add-item-btn" onClick={addItem}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-dashed border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-900 hover:text-slate-900">
                <Plus className="h-4 w-4" /> {t("add_row")}
              </button>
              <span className="hidden text-xs text-slate-400 md:inline">{t("edit_hint")}</span>
              {delivery.status === "checked" ? (
                <span data-testid="delivery-confirmed" className="inline-flex items-center justify-center gap-1.5 text-sm font-bold text-green-800">
                  <CheckCircle2 className="h-4 w-4" /> {t("confirmed")}
                </span>
              ) : (
                <button type="button" data-testid="confirm-delivery-btn" onClick={() => updateDelivery({ status: "checked" }, t("saved"))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800">
                  <CheckCircle2 className="h-4 w-4" /> {t("confirm")}
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
