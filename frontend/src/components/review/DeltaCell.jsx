import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { money, pct, price } from "@/lib/format";

export const TONE = {
  up: { text: "text-red-800", chip: "bg-red-100 text-red-800", row: "bg-red-50/40" },
  down: { text: "text-green-800", chip: "bg-green-100 text-green-800", row: "bg-green-50/30" },
  same: { text: "text-slate-500", chip: "bg-slate-100 text-slate-600", row: "" },
  new: { text: "text-slate-500", chip: "bg-blue-50 text-blue-700", row: "" },
};

const ICON = { up: ArrowUpRight, down: ArrowDownRight, same: Minus };

export const DeltaCell = ({ row, tid = "" }) => {
  const { t, lang } = useSettings();
  const tone = TONE[row.status];
  const Icon = ICON[row.status];
  const shownPct = row.pack_info ? row.pack_info.pct : row.delta_pct;

  if (row.status === "new") {
    return <span data-testid={`item-delta-value${tid}`} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone.chip}`}>{t("status_new")}</span>;
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <span data-testid={`item-delta-value${tid}`} className={`font-mono text-sm font-semibold ${tone.text}`}>
          {money(row.delta_abs, lang, true)}
        </span>
        <span data-testid={`item-delta-percent${tid}`} className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-mono text-xs font-semibold ${tone.chip}`}>
          {Icon && <Icon className="h-3 w-3" />} {pct(shownPct, lang)}
        </span>
      </div>
      {row.pack_info && (
        <span data-testid={`item-pack-info${tid}`} className="font-mono text-[11px] text-orange-800">
          {t("per_base", { unit: row.pack_info.base_unit })}: {price(row.pack_info.per_base_prev, lang)} → {price(row.pack_info.per_base_cur, lang)} zł
        </span>
      )}
    </div>
  );
};

export const AttentionTags = ({ reasons }) => {
  const { t } = useSettings();
  if (!reasons?.length) return null;
  return (
    <div className="flex flex-wrap gap-1 px-2" data-testid="item-attention-tags">
      {reasons.map((r) => (
        <span key={r} className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
          {t(`att_${r}`)}
        </span>
      ))}
    </div>
  );
};
