import { FileSpreadsheet, Scale, TrendingDown, TrendingUp } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { money } from "@/lib/format";

const Kpi = ({ testId, icon: Icon, label, value, detail, tone = "", delay }) => (
  <div data-testid={testId} className={`card-surface rise ${delay} flex flex-col justify-between gap-4 p-4 sm:p-5`}>
    <div className="flex items-center justify-between">
      <span className="label-caps">{label}</span>
      <Icon className={`h-4 w-4 ${tone || "text-slate-400"}`} strokeWidth={2} />
    </div>
    <div>
      <p data-testid={`${testId}-value`} className={`font-mono text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl ${tone || "text-slate-900"}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  </div>
);

export const KpiCards = ({ summary }) => {
  const { t, lang } = useSettings();
  const d = summary.total_delta;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Kpi testId="kpi-card-total-items" icon={FileSpreadsheet} label={t("kpi_total")} value={summary.total}
        detail={`${summary.new} ${t("kpi_new")} · ${summary.attention} ${t("kpi_attention")}`} delay="rise-1" />
      <Kpi testId="kpi-card-increased-count" icon={TrendingUp} label={t("kpi_up")} value={summary.up}
        tone={summary.up ? "text-red-800" : ""} detail={`${summary.total ? Math.round((summary.up / summary.total) * 100) : 0}%`} delay="rise-2" />
      <Kpi testId="kpi-card-decreased-count" icon={TrendingDown} label={t("kpi_down")} value={summary.down + summary.same}
        tone={summary.down ? "text-green-800" : ""} detail={t("kpi_down_detail", { down: summary.down, same: summary.same })} delay="rise-3" />
      <Kpi testId="kpi-card-total-delta" icon={Scale} label={t("kpi_delta")} value={money(d, lang, true)}
        tone={d > 0 ? "text-red-800" : d < 0 ? "text-green-800" : ""} detail={t("kpi_delta_hint")} delay="rise-4" />
    </div>
  );
};
