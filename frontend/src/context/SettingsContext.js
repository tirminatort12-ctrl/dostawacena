import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { translate } from "@/lib/i18n";

const SettingsContext = createContext(null);

const usePersisted = (key, initial) => {
  const [value, setValue] = useState(() => localStorage.getItem(key) || initial);
  useEffect(() => localStorage.setItem(key, value), [key, value]);
  return [value, setValue];
};

export const SettingsProvider = ({ children }) => {
  const [lang, setLang] = usePersisted("dc_lang", "pl");
  const [tax, setTax] = usePersisted("dc_tax", "net");
  const [mode, setMode] = usePersisted("dc_mode", "same");
  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <SettingsContext.Provider value={{ lang, setLang, tax, setTax, mode, setMode, t }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
