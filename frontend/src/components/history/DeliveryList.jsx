import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Inbox } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { listDeliveries } from "@/lib/api";
import { date, money } from "@/lib/format";
import { StatusBadge } from "@/components/common/StatusBadge";

export const DeliveryList = () => {
  const { t, lang } = useSettings();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    listDeliveries().then(setRows).catch(() => setRows([]));
  }, []);

  if (rows && !rows.length) {
    return (
      <div data-testid="history-empty" className="flex flex-col items-center gap-2 p-12 text-center text-sm text-slate-500">
        <Inbox className="h-7 w-7 text-slate-300" /> {t("history_empty")}
      </div>
    );
  }
  return (
    <ul data-testid="delivery-history-container" className="divide-y divide-slate-100">
      <li className="hidden grid-cols-12 gap-3 px-5 py-3 md:grid">
        {[["h_date", "col-span-2"], ["h_supplier", "col-span-4"], ["h_doc", "col-span-2"], ["h_items", "col-span-1"], ["h_total", "col-span-1"], ["h_status", "col-span-2"]].map(([k, span]) => (
          <span key={k} className={`label-caps ${span}`}>{t(k)}</span>
        ))}
      </li>
      {rows?.map((r) => (
        <li key={r.id}>
          <Link to={`/delivery/${r.id}`} data-testid="delivery-history-row"
            className="grid grid-cols-2 items-center gap-x-3 gap-y-1 px-5 py-4 transition-colors duration-150 hover:bg-slate-50 md:grid-cols-12">
            <span className="font-mono text-sm text-slate-600 md:col-span-2">{date(r.date, lang)}</span>
            <span className="order-first col-span-2 flex min-w-0 items-center gap-2 font-semibold md:order-none md:col-span-4">
              <span className="truncate">{r.supplier || t("supplier_unknown")}</span>
              {r.is_demo && <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">{t("demo_badge")}</span>}
            </span>
            <span className="truncate font-mono text-xs text-slate-500 md:col-span-2">{r.doc_number || "—"}</span>
            <span className="font-mono text-sm md:col-span-1">{r.items_count}</span>
            <span className="font-mono text-sm md:col-span-1">{money(r.total_net, lang)}</span>
            <span className="flex items-center justify-between md:col-span-2">
              <StatusBadge status={r.status} />
              <ChevronRight className="h-4 w-4 text-slate-300" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};
