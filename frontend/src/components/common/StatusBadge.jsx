import { useSettings } from "@/context/SettingsContext";

const STYLES = {
  processing: "bg-blue-50 text-blue-700 border-blue-200",
  review: "bg-orange-50 text-orange-800 border-orange-200",
  checked: "bg-green-50 text-green-800 border-green-200",
  error: "bg-red-50 text-red-800 border-red-200",
};

export const StatusBadge = ({ status, testId }) => {
  const { t } = useSettings();
  return (
    <span data-testid={testId} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {t(`st_${status}`)}
    </span>
  );
};
