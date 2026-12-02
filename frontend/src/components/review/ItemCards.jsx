import { Trash2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { AttentionTags, DeltaCell } from "@/components/review/DeltaCell";
import { CurField, NameField, PackField, PrevField, PrevNote, QtyField, UnitSelect, VatField } from "@/components/review/ItemFields";

const Card = ({ row, onEdit, onDelete }) => {
  const { t } = useSettings();
  const edit = (body) => onEdit(row.id, body);
  const tid = "-mobile";
  const border = row.attention.length ? "border-l-orange-400" : row.status === "up" ? "border-l-red-300" : "border-l-slate-200";
  return (
    <li data-testid="comparison-card" className={`rounded-xl border border-l-4 border-slate-200 bg-white p-3 shadow-sm ${border}`}>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1"><NameField row={row} onEdit={edit} tid={tid} /></div>
        <button type="button" data-testid="item-delete-btn-mobile" onClick={() => onDelete(row.id)} className="p-2 text-slate-300 hover:text-red-700">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <div className="w-20"><QtyField row={row} onEdit={edit} tid={tid} /></div>
        <UnitSelect row={row} onEdit={edit} tid={tid} />
        <div className="w-24"><PackField row={row} onEdit={edit} tid={tid} /></div>
        <div className="w-16"><VatField row={row} onEdit={edit} tid={tid} /></div>
      </div>
      <AttentionTags reasons={row.attention} />
      <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2">
        <div>
          <p className="label-caps px-2">{t("col_prev")}</p>
          <PrevField row={row} onEdit={edit} tid={tid} />
          <div className="px-2 text-right"><PrevNote row={row} /></div>
        </div>
        <div>
          <p className="label-caps px-2 text-right">{t("col_cur")}</p>
          <CurField row={row} onEdit={edit} tid={tid} />
        </div>
      </div>
      <div className="mt-2 flex justify-end"><DeltaCell row={row} tid={tid} /></div>
    </li>
  );
};

export const ItemCards = ({ rows, onEdit, onDelete }) => (
  <ul data-testid="comparison-cards-container" className="space-y-3 p-3 md:hidden">
    {rows.map((r) => <Card key={r.id} row={r} onEdit={onEdit} onDelete={onDelete} />)}
  </ul>
);
