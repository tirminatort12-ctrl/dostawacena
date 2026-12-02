import { AlertTriangle, Loader2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export const ProcessingState = () => {
  const { t } = useSettings();
  return (
    <div data-testid="processing-state" className="card-surface flex flex-col items-center gap-3 p-12 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      <p className="text-lg font-bold">{t("processing_title")}</p>
      <p className="text-sm text-slate-500">{t("processing_sub")}</p>
    </div>
  );
};

export const ErrorBanner = ({ code }) => {
  const { t } = useSettings();
  return (
    <div data-testid="recognition-error-banner" className="flex gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-orange-900">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-bold">{t("err_title")}</p>
        <p className="text-sm">{t(`err_${code || "generic"}`)} {t("err_hint")}</p>
      </div>
    </div>
  );
};
