import { cookies } from "next/headers";
import hi from "@/messages/hi.json";
import en from "@/messages/en.json";
import hiMore from "@/messages/hi.more.json";
import enMore from "@/messages/en.more.json";

export type Lang = "hi" | "en";
export type Messages = Record<string, string>;

export const MESSAGES: Record<Lang, Messages> = { hi: { ...hi, ...hiMore }, en: { ...en, ...enMore } };

export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "hi";
}

export function translator(lang: Lang) {
  const m = MESSAGES[lang];
  return (key: string, vars?: Record<string, string | number>) => {
    let s = m[key] ?? MESSAGES.en[key] ?? key;
    for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: translator(lang) };
}
