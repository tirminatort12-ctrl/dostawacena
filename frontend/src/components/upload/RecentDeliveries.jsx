import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Inbox } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { listDeliveries } from "@/lib/api";
import { useAccount } from "@/context/AccountContext";
import { date, money } from "@/lib/format";
import { StatusBadge } from "@/components/common/StatusBadge";

export const RecentDeliveries = () => {
  const { t, lang } = useSettings();
  const { isSignedIn } = useAccount();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    if (!isSignedIn) return setRows([]);
    listDeliveries().then((d) => setRows(d.slice(0, 5))).catch(() => setRows([]));
  }, [isSignedIn]);

  return (
    <section data-testid="recent-deliveries" className="card-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="label-caps">{t("recent")}</h2>
        <Link to="/history" data-testid="recent-see-all" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
          {t("see_all")} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {rows && rows.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-slate-500">
          <Inbox className="h-6 w-6 text-slate-300" /> {t(isSignedIn ? "recent_empty" : "recent_signed_out")}
        </div>
      )}
      <ul className="divide-y divide-slate-100">
        {rows?.map((r) => (
          <li key={r.id}>
            <Link to={`/delivery/${r.id}`} data-testid="recent-delivery-row"
              className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{r.supplier || t("supplier_unknown")}</p>
                <p className="font-mono text-xs text-slate-500">{date(r.date, lang)} · {money(r.total_net, lang)}</p>
              </div>
              <StatusBadge status={r.status} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
