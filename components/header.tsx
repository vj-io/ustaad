"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "./i18n-client";
import type { Role } from "@/lib/schemas";

const ROLES: Role[] = ["master", "trainee", "supervisor", "cluster_officer"];
const NAV = [
  ["/demo", "nav.demo"],
  ["/judge", "nav.judge"],
  ["/capture", "nav.capture"],
  ["/sop", "nav.sops"],
  ["/tutor", "nav.tutor"],
  ["/assess", "nav.assess"],
  ["/review", "nav.review"],
  ["/cluster", "nav.cluster"],
  ["/eval", "nav.eval"],
] as const;

export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function Header({ role }: { role: Role }) {
  const { lang, t } = useT();
  const router = useRouter();
  const path = usePathname();
  return (
    <header className="border-b-2 border-ink bg-paper/90">
      <div className="max-w-6xl mx-auto px-4 pt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/" className="hand text-3xl font-bold leading-none">
          <span className="swash">{t("app.name")}</span>
        </Link>
        <span className="hand text-sm border-2 border-dashed border-ink px-2 rounded-md">{t("demo.banner")}</span>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <label className="sr-only" htmlFor="role">{t("role.label")}</label>
          <select
            id="role"
            className="field !min-h-10 !py-1 !w-auto hand font-bold"
            value={role}
            onChange={(e) => {
              setCookie("role", e.target.value);
              router.refresh();
            }}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`role.${r}`)}
              </option>
            ))}
          </select>
          <button
            className="hand font-bold flex items-center gap-1.5 min-h-10 px-1"
            aria-label={lang === "hi" ? "English" : "हिंदी"}
            onClick={() => {
              setCookie("lang", lang === "hi" ? "en" : "hi");
              router.refresh();
            }}
          >
            <span className={lang === "hi" ? "swash" : "text-muted"}>हिं</span>
            <svg viewBox="0 0 52 28" className="w-12 h-7" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
              <path d="M14 3c8-1 17-1 25 0 7 1 11 6 11 11s-4 10-11 11c-8 1-17 1-25 0C7 24 2 20 2 14S7 4 14 3z" fill="var(--color-card)" />
              <circle cx={lang === "hi" ? 14 : 38} cy="14" r="8" fill="var(--color-marker)" />
            </svg>
            <span className={lang === "en" ? "swash" : "text-muted"}>EN</span>
          </button>
        </div>
        <nav className="w-full flex gap-1 overflow-x-auto pt-1 -mb-[2px]" aria-label="Main">
          {NAV.map(([href, key]) => (
            <Link key={href} href={href} className="tab shrink-0" aria-current={path.startsWith(href) ? "page" : undefined}>
              {t(key)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
