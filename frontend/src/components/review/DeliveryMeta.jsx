import { Link } from "react-router-dom";
import { ArrowLeft, Download, FileText, History, Trash2 } from "lucide-react";
import { date } from "@/lib/format";
import { useSettings } from "@/context/SettingsContext";
import { EditableField } from "@/components/common/EditableField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { download, exportPath, filePath } from "@/lib/api";

const Meta = ({ label, children }) => (
  <div className="min-w-0">
    <p className="label-caps px-2">{label}</p>
    {children}
  </div>
);

export const DeliveryMeta = ({ delivery, onUpdate, onDelete }) => {
  const { t, lang, tax, mode } = useSettings();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" data-testid="header-new-scan-btn" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> {t("back")}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {delivery.files.map((f, i) => (
            <button key={i} type="button" onClick={() => download(filePath(delivery.id, i), f.filename)} data-testid={`open-original-file-btn-${i}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
              <FileText className="h-4 w-4" /> {t("open_file")}{delivery.files.length > 1 ? ` ${i + 1}` : ""}
            </button>
          ))}
          <button type="button" onClick={() => download(exportPath(delivery.id), `porownanie-${(delivery.doc_number || delivery.id.slice(0, 8)).replaceAll("/", "-")}.csv`, { tax, mode, lang })}
            data-testid="header-export-csv-btn"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
            <Download className="h-4 w-4" /> {t("export_csv")}
          </button>
          <button type="button" data-testid="delete-delivery-btn" onClick={onDelete}
            className="rounded-full border border-slate-200 bg-white p-2 text-slate-400 transition-colors hover:border-red-200 hover:text-red-700">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="rise">
        <div className="flex flex-wrap items-center gap-2 px-2">
          <StatusBadge status={delivery.status} testId="delivery-status-badge" />
          {delivery.is_demo && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{t("demo_badge")}</span>}
        </div>
        <EditableField testId="delivery-supplier-input" value={delivery.supplier} placeholder={t("supplier_unknown")}
          className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl" onCommit={(v) => onUpdate({ supplier: v })} />
        {delivery.baselines.length > 0 && (
          <div data-testid="baselines-list" className="mx-2 mt-2 flex flex-wrap items-center gap-2">
            {delivery.baselines.some((b) => b.status === "error") && (
              <p data-testid="baseline-error-note" className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{t("baseline_failed_note")}</p>
            )}
            <span className="inline-flex items-center gap-1.5 text-sm text-slate-600"><History className="h-4 w-4" /> {t("compared_with_n", { n: delivery.baselines.length })}:</span>
            {delivery.baselines.map((b) => (
              <Link key={b.id} to={`/delivery/${b.id}`} data-testid="baseline-delivery-link"
                className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 transition-colors hover:bg-slate-200">
                <span className="font-semibold">{b.supplier || t("supplier_unknown")}</span>
                <span className="font-mono text-xs">{date(b.date, lang)} {b.doc_number}</span>
                {b.status === "error" && (
                  <span data-testid="baseline-error-badge" className="rounded-md bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800">{t("baseline_failed")}</span>
                )}
              </Link>
            ))}
          </div>
        )}
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 sm:max-w-3xl">
          <Meta label={t("doc_number")}>
            <EditableField testId="delivery-docnumber-input" value={delivery.doc_number} placeholder="—" className="font-mono text-sm"
              onCommit={(v) => onUpdate({ doc_number: v })} />
          </Meta>
          <Meta label={t("doc_date")}>
            <input type="date" data-testid="delivery-date-input" value={delivery.doc_date || ""} onChange={(e) => onUpdate({ doc_date: e.target.value })}
              className="cell-input font-mono text-sm" />
          </Meta>
          <Meta label={t("nip")}>
            <EditableField testId="delivery-nip-input" value={delivery.supplier_nip} placeholder="—" className="font-mono text-sm"
              onCommit={(v) => onUpdate({ supplier_nip: v })} />
          </Meta>
        </div>
      </div>
    </div>
  );
};
