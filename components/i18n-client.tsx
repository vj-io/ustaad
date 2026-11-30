"use client";
import { createContext, useContext } from "react";
import type { Messages } from "@/lib/i18n";

const Ctx = createContext<{ lang: "hi" | "en"; m: Messages }>({ lang: "hi", m: {} });

export function I18nProvider({ lang, messages, children }: { lang: "hi" | "en"; messages: Messages; children: React.ReactNode }) {
  return <Ctx.Provider value={{ lang, m: messages }}>{children}</Ctx.Provider>;
}

export function useT() {
  const { lang, m } = useContext(Ctx);
  const t = (key: string, vars?: Record<string, string | number>) => {
    let s = m[key] ?? key;
    for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
  return { lang, t };
}
