import { Trash2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { AttentionTags, DeltaCell, TONE } from "@/components/review/DeltaCell";
import { CurField, NameField, PackField, PrevField, PrevNote, QtyField, UnitSelect, VatField } from "@/components/review/ItemFields";

const Row = ({ row, onEdit, onDelete }) => {
  const edit = (body) => onEdit(row.id, body);
  const attention = row.attention.length > 0;
  return (
    <tr data-testid="comparison-table-row" className={`group border-b border-slate-100 align-top transition-colors duration-150 hover:bg-slate-50/80 ${TONE[row.status].row}`}>
      <td className={`py-2 pl-3 pr-2 ${attention ? "border-l-[3px] border-l-orange-400" : "border-l-[3px] border-l-transparent"}`}>
        <NameField row={row} onEdit={edit} tid="" />
        <div className="flex items-center gap-1">
          <div className="w-28"><PackField row={row} onEdit={edit} tid="" /></div>
          <AttentionTags reasons={row.attention} />
        </div>
      </td>
      <td className="py-2">
        <div className="flex items-center justify-end">
          <div className="w-20"><QtyField row={row} onEdit={edit} tid="" /></div>
          <UnitSelect row={row} onEdit={edit} tid="" />
        </div>
      </td>
      <td className="w-20 py-2"><VatField row={row} onEdit={edit} tid="" /></td>
      <td className="w-32 py-2 text-right">
        <PrevField row={row} onEdit={edit} tid="" />
        <div className="px-2"><PrevNote row={row} /></div>
      </td>
      <td className="w-32 py-2"><CurField row={row} onEdit={edit} tid="" /></td>
      <td className="py-3 pr-2 text-right"><DeltaCell row={row} /></td>
      <td className="w-10 py-2 pr-3">
        <button type="button" data-testid="item-delete-btn" onClick={() => onDelete(row.id)}
          className="rounded-md p-2 text-slate-300 opacity-0 transition-[opacity,color] duration-150 hover:text-red-700 focus:opacity-100 group-hover:opacity-100">
          <Trash2 className="h-4 w-4" />
        </button>
      </td>
    </tr>
  );
};

export const ItemsTable = ({ rows, tax, onEdit, onDelete }) => {
  const { t } = useSettings();
  const suffix = tax === "net" ? t("tax_net") : t("tax_gross");
  return (
    <div data-testid="comparison-table-container" className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[860px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left">
            <th className="label-caps py-3 pl-5">{t("col_item")}</th>
            <th className="label-caps py-3 pr-4 text-right">{t("col_qty")}</th>
            <th className="label-caps py-3 pr-2 text-right">{t("col_vat")}</th>
            <th className="label-caps py-3 pr-2 text-right">{t("col_prev")} <span className="normal-case tracking-normal text-slate-400">({suffix})</span></th>
            <th className="label-caps py-3 pr-2 text-right">{t("col_cur")} <span className="normal-case tracking-normal text-slate-400">({suffix})</span></th>
            <th className="label-caps py-3 pr-2 text-right">{t("col_delta")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => <Row key={r.id} row={r} onEdit={onEdit} onDelete={onDelete} />)}
        </tbody>
      </table>
    </div>
  );
};
