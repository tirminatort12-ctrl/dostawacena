import { useEffect, useState } from "react";

// Inline input that commits on blur / Enter and reverts on Escape.
export const EditableField = ({ value, display, onCommit, testId, className = "", align = "left", placeholder }) => {
  const [draft, setDraft] = useState(display ?? value ?? "");
  useEffect(() => setDraft(display ?? value ?? ""), [display, value]);

  const commit = () => {
    if (String(draft) !== String(display ?? value ?? "")) onCommit(draft);
  };

  return (
    <input
      data-testid={testId}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(display ?? value ?? "");
          setTimeout(() => e.target.blur());
        }
      }}
      className={`cell-input ${align === "right" ? "text-right" : ""} ${className}`}
    />
  );
};
