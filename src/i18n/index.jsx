import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import en from './en';
import tr from './tr';

const dicts = { en, tr };

const I18nContext = createContext({
  lang: 'en',
  t: (key) => key,
  setLang: () => {},
});

export function useI18n() {
  return useContext(I18nContext);
}

export function I18nProvider({ children, defaultLang }) {
  const [lang, setLangState] = useState(defaultLang || 'en');

  const setLang = useCallback((l) => {
    setLangState(l);
    try { localStorage.setItem('imgcrush-lang', l); } catch {}
  }, []);

  useEffect(() => {
    const win = window;
    if (win.api && win.api.getLocale) {
      win.api.getLocale().then((locale) => {
        if (locale.startsWith('tr')) setLang('tr');
      });
    }
  }, [setLang]);

  const t = useCallback((key, vars) => {
    const dict = dicts[lang] || dicts.en;
    let text = dict[key] || dicts.en[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{${k}}`, v);
      }
    }
    return text;
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, t, setLang }}>
      {children}
    </I18nContext.Provider>
  );
}
