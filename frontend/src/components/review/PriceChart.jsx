import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LineChart as ChartIcon } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { date, pct, price } from "@/lib/format";

const ChartTooltip = ({ active, payload, lang, t }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-mono font-bold">{price(p.price, lang)}</p>
      <p className="text-slate-500">{date(p.date, lang)}{p.current ? ` · ${t("chart_now")}` : ""}</p>
      {p.supplier && <p className="text-slate-500">{p.supplier}</p>}
      {p.pack_size && <p className="text-slate-500">{p.pack_size} {p.pack_unit}</p>}
    </div>
  );
};

const Dot = ({ cx, cy, payload }) => (
  <circle cx={cx} cy={cy} r={payload.current ? 6 : 4} fill={payload.current ? "#0f172a" : "#fff"} stroke="#0f172a" strokeWidth={2} />
);

// Price history of one product across all compared invoices.
export const PriceChart = ({ rows }) => {
  const { t, lang } = useSettings();
  const items = useMemo(
    () => rows.filter((r) => r.series?.length >= 2).sort((a, b) => Math.abs(b.effective_pct || 0) - Math.abs(a.effective_pct || 0)),
    [rows],
  );
  const [selected, setSelected] = useState(null);
  if (!items.length) return null;
  const item = items.find((r) => r.id === selected) || items[0];
  const series = item.series;
  const first = series[0].price;
  const last = series[series.length - 1].price;
  const change = first ? ((last - first) / first) * 100 : null;
  const tone = change > 0.05 ? "text-red-800" : change < -0.05 ? "text-green-800" : "text-slate-600";

  return (
    <section data-testid="price-chart" className="card-surface overflow-hidden">
      <div className="flex flex-col gap-1 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold"><ChartIcon className="h-4 w-4" /> {t("chart_title")}</p>
          <p className="mt-0.5 text-xs text-slate-500">{t("chart_sub")}</p>
        </div>
        <p data-testid="price-chart-change" className={`font-mono text-sm font-bold ${tone}`}>
          {date(series[0].date, lang)} → {date(series[series.length - 1].date, lang)}: {change === null ? "—" : pct(change, lang)}
        </p>
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 py-3 sm:px-6">
        {items.map((r) => (
          <button key={r.id} type="button" data-testid="price-chart-item-chip" onClick={() => setSelected(r.id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              r.id === item.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
            }`}>
            {r.name || "—"}
            {r.effective_pct ? <span className="ml-1.5 font-mono opacity-75">{pct(r.effective_pct, lang)}</span> : null}
          </button>
        ))}
      </div>
      <div className="h-64 px-2 pb-4 sm:h-72 sm:px-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tickFormatter={(d) => date(d, lang)} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <YAxis width={56} tickFormatter={(v) => v.toFixed(2)} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false}
              domain={["auto", "auto"]} />
            <Tooltip content={<ChartTooltip lang={lang} t={t} />} />
            <Line type="monotone" dataKey="price" stroke="#0f172a" strokeWidth={2} dot={<Dot />} activeDot={{ r: 7 }} isAnimationActive />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
