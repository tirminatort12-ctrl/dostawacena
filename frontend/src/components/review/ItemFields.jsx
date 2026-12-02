import { toast } from "sonner";
import { useSettings } from "@/context/SettingsContext";
import { EditableField } from "@/components/common/EditableField";
import { num, packLabel, parseNum, parsePack, price } from "@/lib/format";

const UNITS = ["szt", "kg", "l", "op", "g", "ml"];

// Shared inline-editable fields used by both the desktop table and mobile cards.
const useNumCommit = (onEdit, key) => {
  const { t } = useSettings();
  return (raw) => {
    const v = parseNum(raw);
    if (Number.isNaN(v)) return toast.error(t("err_generic"));
    onEdit({ [key]: v });
  };
};

export const NameField = ({ row, onEdit, tid }) => {
  const { t } = useSettings();
  return (
    <EditableField testId={`item-name-input${tid}`} value={row.name} placeholder={t("col_item")}
      className="font-semibold text-slate-900" onCommit={(v) => onEdit({ name: v })} />
  );
};

export const QtyField = ({ row, onEdit, tid }) => {
  const { lang } = useSettings();
  return (
    <EditableField testId={`item-qty-input${tid}`} display={num(row.quantity, lang, 3)} align="right"
      className="font-mono text-sm" onCommit={useNumCommit(onEdit, "quantity")} />
  );
};

export const UnitSelect = ({ row, onEdit, tid }) => {
  const units = UNITS.includes(row.unit) ? UNITS : [row.unit, ...UNITS];
  return (
    <select data-testid={`item-unit-select${tid}`} value={row.unit} onChange={(e) => onEdit({ unit: e.target.value })}
      className="cell-input w-auto cursor-pointer pr-1 text-sm text-slate-600">
      {units.map((u) => <option key={u} value={u}>{u}</option>)}
    </select>
  );
};

export const PackField = ({ row, onEdit, tid }) => {
  const { lang, t } = useSettings();
  const commit = (raw) => {
    if (!String(raw).trim()) return onEdit({ pack_size: null, pack_unit: null });
    const p = parsePack(raw);
    if (!p) return toast.error("200 g · 1 kg · 500 ml · 1 l · 100 szt");
    onEdit(p);
  };
  return (
    <EditableField testId={`item-pack-input${tid}`} display={packLabel(row.pack_size, row.pack_unit, lang)}
      placeholder={t("pack")} className="font-mono text-xs text-slate-500" onCommit={commit} />
  );
};

export const VatField = ({ row, onEdit, tid }) => {
  const { lang } = useSettings();
  return (
    <EditableField testId={`item-vat-input${tid}`} display={row.vat_rate === null ? "" : `${num(row.vat_rate, lang)}%`}
      placeholder="—" align="right" className="font-mono text-xs text-slate-500" onCommit={useNumCommit(onEdit, "vat_rate")} />
  );
};

export const PrevField = ({ row, onEdit, tid }) => {
  const { lang } = useSettings();
  return (
    <EditableField testId={`item-past-price-input${tid}`} display={price(row.prev?.price, lang)} placeholder="—"
      align="right" className="font-mono text-sm text-slate-500" onCommit={useNumCommit(onEdit, "prev_price")} />
  );
};

export const CurField = ({ row, onEdit, tid }) => {
  const { lang } = useSettings();
  return (
    <EditableField testId={`item-current-price-input${tid}`} display={price(row.price, lang)} placeholder="—"
      align="right" className="font-mono text-sm font-bold text-slate-900" onCommit={useNumCommit(onEdit, "price")} />
  );
};

export const PrevNote = ({ row }) => {
  const { t, lang } = useSettings();
  if (!row.prev) return <span className="text-[11px] text-slate-400">{t("no_prev")}</span>;
  if (row.prev.source === "manual") return <span className="text-[11px] text-blue-600">{t("prev_manual")}</span>;
  const d = new Date(`${row.prev.date}T00:00:00`).toLocaleDateString(lang === "ru" ? "ru-RU" : "pl-PL");
  return <span className="text-[11px] text-slate-400">{t("prev_from", { date: d })}</span>;
};
