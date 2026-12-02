import { Search } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export const FILTERS = {
  all: () => true,
  increased: (r) => r.status === "up",
  attention: (r) => r.attention.length > 0,
};

export const FilterBar = ({ filter, setFilter, query, setQuery, summary }) => {
  const { t } = useSettings();
  const chips = [
    { id: "all", label: t("filter_all"), count: summary.total },
    { id: "increased", label: t("filter_up"), count: summary.up },
    { id: "attention", label: t("filter_attention"), count: summary.attention },
  ];
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
        {chips.map((c) => {
          const active = filter === c.id;
          return (
            <button key={c.id} type="button" data-testid={`filter-chip-${c.id}`} onClick={() => setFilter(c.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors duration-150 ${
                active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}>
              {c.label}
              <span className={`rounded-full px-1.5 font-mono text-xs ${active ? "bg-white/15" : "bg-slate-100"}`}>{c.count}</span>
            </button>
          );
        })}
      </div>
      <label className="relative block lg:w-64">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input data-testid="table-search-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")}
          className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
      </label>
    </div>
  );
};
