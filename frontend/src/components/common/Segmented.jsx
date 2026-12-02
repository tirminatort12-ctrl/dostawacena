export const Segmented = ({ value, onChange, options, testId, size = "md" }) => (
  <div
    data-testid={testId}
    className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-0.5"
    role="radiogroup"
  >
    {options.map((o) => {
      const active = o.value === value;
      return (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={active}
          data-testid={`${testId}-${o.value}`}
          onClick={() => onChange(o.value)}
          className={`rounded-full font-semibold transition-colors duration-150 ${
            size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-xs sm:text-sm"
          } ${active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
        >
          {o.label}
        </button>
      );
    })}
  </div>
);
