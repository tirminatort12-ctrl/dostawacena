import { useRef, useState } from "react";
import { Camera, FileText, ImageIcon, Plus, UploadCloud, X } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,image/*";
const MAX_FILES = 10;

const FileRow = ({ file, index, onRemove, disabled, tid }) => {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  return (
    <li data-testid={`${tid}-selected-file`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700">
        {isPdf ? <FileText className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{index + 1}. {file.name}</p>
        <p className="font-mono text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
      </div>
      {!disabled && (
        <button type="button" data-testid={`${tid}-remove-file-btn`} onClick={onRemove}
          className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
          <X className="h-4 w-4" />
        </button>
      )}
    </li>
  );
};

// Multi-file dropzone: pages / photos of one delivery document.
export const Dropzone = ({ files, onChange, disabled, tid = "invoice", compact = false }) => {
  const { t } = useSettings();
  const inputRef = useRef(null);
  const cameraRef = useRef(null);
  const [over, setOver] = useState(false);

  const add = (list) => {
    if (!list?.length) return;
    onChange([...files, ...Array.from(list)].slice(0, MAX_FILES));
  };
  const pickers = (
    <>
      <input ref={inputRef} data-testid={`${tid}-file-input`} type="file" multiple accept={ACCEPT} className="hidden"
        onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <input ref={cameraRef} data-testid={`${tid}-camera-input`} type="file" accept="image/*" capture="environment"
        className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
    </>
  );
  const buttons = (
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" data-testid={`${tid}-camera-btn`} onClick={() => cameraRef.current?.click()} disabled={disabled}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:hidden">
        <Camera className="h-4 w-4" /> {files.length ? t("drop_camera_more") : t("drop_camera")}
      </button>
      {files.length > 0 && files.length < MAX_FILES && (
        <button type="button" data-testid={`${tid}-add-more-btn`} onClick={() => inputRef.current?.click()} disabled={disabled}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
          <Plus className="h-4 w-4" /> {t("drop_add_more")}
        </button>
      )}
    </div>
  );

  return (
    <div
      data-testid={`${tid}-dropzone`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) add(e.dataTransfer.files); }}
      className={`paper-grid relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 text-center transition-colors duration-200 sm:px-6 ${
        compact ? "min-h-[180px] py-6" : "min-h-[260px] py-8"
      } ${over ? "border-blue-500 bg-blue-50/60" : "border-slate-300 bg-white hover:border-slate-400"}`}
    >
      {pickers}
      {files.length ? (
        <div className="w-full max-w-lg space-y-3">
          <ul className="space-y-2">
            {files.map((f, i) => (
              <FileRow key={`${f.name}-${i}`} file={f} index={i} disabled={disabled} tid={tid}
                onRemove={() => onChange(files.filter((_, j) => j !== i))} />
            ))}
          </ul>
          <p className="text-xs text-slate-500">{t("drop_pages_hint")}</p>
          {!disabled && buttons}
        </div>
      ) : (
        <>
          <span className={`mb-4 grid place-items-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/10 ${compact ? "h-11 w-11" : "h-14 w-14"}`}>
            <UploadCloud className={compact ? "h-5 w-5" : "h-7 w-7"} strokeWidth={1.8} />
          </span>
          <p className="text-base font-bold tracking-tight sm:text-lg">{t("drop_title")}</p>
          <p className="mb-4 mt-1 text-sm text-slate-500">
            {t("drop_or")}{" "}
            <button type="button" data-testid={`${tid}-choose-file-btn`} onClick={() => inputRef.current?.click()}
              className="font-semibold text-blue-600 underline-offset-4 hover:underline">
              {t("drop_choose")}
            </button>
          </p>
          {buttons}
          <p className="mt-4 font-mono text-xs text-slate-400">{t("drop_hint")}</p>
        </>
      )}
    </div>
  );
};
