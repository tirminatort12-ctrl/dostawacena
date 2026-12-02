const locale = (lang) => (lang === "ru" ? "ru-RU" : "pl-PL");

export const money = (v, lang, signed = false) => {
  if (v === null || v === undefined) return "—";
  const s = new Intl.NumberFormat(locale(lang), { style: "currency", currency: "PLN" }).format(v);
  return signed && v > 0 ? `+${s}` : s;
};

export const num = (v, lang, digits = 2, minDigits = 0) =>
  v === null || v === undefined
    ? ""
    : new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: minDigits }).format(v);

export const price = (v, lang) => num(v, lang, 2, 2);

export const pct = (v, lang) => {
  if (v === null || v === undefined) return "—";
  const s = new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 1 }).format(v);
  return `${v > 0 ? "+" : ""}${s}%`;
};

export const date = (iso, lang) => {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return d.toLocaleDateString(locale(lang), { day: "2-digit", month: "2-digit", year: "numeric" });
};

export const parseNum = (s) => {
  if (s === null || s === undefined) return null;
  const clean = String(s).replace(/\s|zł|zl|%/gi, "").replace(",", ".");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : NaN;
};

export const parsePack = (s) => {
  const m = String(s || "").trim().toLowerCase().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(g|kg|ml|l|szt)?$/);
  if (!m) return null;
  return { pack_size: Number(m[1]), pack_unit: m[2] || "g" };
};

export const packLabel = (size, unit, lang) => (size ? `${num(size, lang, 3)} ${unit || ""}`.trim() : "");
