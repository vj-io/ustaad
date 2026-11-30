"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "./i18n-client";
import type { Role } from "@/lib/schemas";

const ROLES: Role[] = ["master", "trainee", "supervisor", "cluster_officer"];
const NAV = [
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
            className="btn !min-h-10 !px-3"
            onClick={() => {
              setCookie("lang", lang === "hi" ? "en" : "hi");
              router.refresh();
            }}
          >
            {lang === "hi" ? "English" : "हिंदी"}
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
