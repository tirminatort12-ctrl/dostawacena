import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { listPrices } from "@/lib/api";
import { date, money, packLabel, pct } from "@/lib/format";

const change = (last, prev) => (last != null && prev ? ((last - prev) / prev) * 100 : null);

export const PriceMemory = () => {
  const { t, lang, tax } = useSettings();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const timer = setTimeout(() => listPrices(q).then(setRows).catch(() => setRows([])), 250);
    return () => clearTimeout(timer);
  }, [q]);

  const last = (r) => (tax === "net" ? r.last_net : r.last_gross);
  const prev = (r) => (tax === "net" ? r.prev_net : r.prev_gross);

  return (
    <div>
      <div className="border-b border-slate-100 p-4">
        <label className="relative block max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input data-testid="price-lookup-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("price_search")}
            className="w-full rounded-full border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </label>
      </div>
      {!rows.length && <p className="p-10 text-center text-sm text-slate-500">{t("prices_empty")}</p>}
      <div className="overflow-x-auto">
        <table data-testid="price-memory-table" className={`w-full min-w-[640px] text-sm ${rows.length ? "" : "hidden"}`}>
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="label-caps py-3 pl-5">{t("p_item")}</th>
              <th className="label-caps py-3 text-right">{t("p_last")} ({tax === "net" ? t("tax_net") : t("tax_gross")})</th>
              <th className="label-caps py-3 text-right">{t("p_prev")}</th>
              <th className="label-caps py-3 text-right">{t("p_change")}</th>
              <th className="label-caps py-3 pr-5 text-right">{t("p_count")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const c = change(last(r), prev(r));
              return (
                <tr key={`${r.name}-${r.supplier}`} data-testid="price-memory-row" className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 pl-5">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.supplier || "—"} {r.pack_size ? `· ${packLabel(r.pack_size, r.pack_unit, lang)}` : ""}</p>
                  </td>
                  <td className="py-3 text-right">
                    <p className="font-mono font-bold">{money(last(r), lang)}</p>
                    <p className="font-mono text-xs text-slate-400">{date(r.last_date, lang)}</p>
                  </td>
                  <td className="py-3 text-right font-mono text-slate-500">{prev(r) != null ? money(prev(r), lang) : "—"}</td>
                  <td className={`py-3 text-right font-mono font-semibold ${c > 0 ? "text-red-800" : c < 0 ? "text-green-800" : "text-slate-400"}`}>{pct(c, lang)}</td>
                  <td className="py-3 pr-5 text-right font-mono text-slate-500">{r.count}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
