import { Check, Loader2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

const STEPS = ["step_1", "step_2", "step_3"];

export const ScanProgress = ({ step }) => {
  const { t } = useSettings();
  const percent = Math.min(100, ((step + 0.5) / STEPS.length) * 100);
  return (
    <div data-testid="scan-step-indicator" className="card-surface rise p-5 sm:p-6">
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-slate-100" data-testid="scan-progress-bar">
        <div className="h-full rounded-full bg-blue-600 transition-[width] duration-700 ease-out" style={{ width: `${percent}%` }} />
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((key, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={key} data-testid={`scan-step-${i + 1}`} className="flex items-center gap-3">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold transition-colors duration-300 ${
                done ? "border-slate-900 bg-slate-900 text-white" : active ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-400"
              }`}>
                {done ? <Check className="h-4 w-4" /> : active ? <Loader2 className="h-4 w-4 animate-spin" /> : i + 1}
              </span>
              <span className={`text-sm font-semibold ${done || active ? "text-slate-900" : "text-slate-400"}`}>{t(key)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
