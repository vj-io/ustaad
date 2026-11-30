"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "./i18n-client";
import type { Role } from "@/lib/schemas";

const ROLES: Role[] = ["master", "trainee", "supervisor", "cluster_officer"];

export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function Header({ role }: { role: Role }) {
  const { lang, t } = useT();
  const router = useRouter();
  return (
    <header className="bg-ink text-paper">
      <div className="max-w-5xl mx-auto px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/" className="text-2xl font-extrabold text-amber">
          {t("app.name")}
        </Link>
        <nav className="flex flex-wrap gap-x-3 text-sm font-semibold">
          <Link href="/judge">{t("nav.judge")}</Link>
          <Link href="/capture">{t("nav.capture")}</Link>
          <Link href="/sop">{t("nav.sops")}</Link>
          <Link href="/tutor">{t("nav.tutor")}</Link>
          <Link href="/assess">{t("nav.assess")}</Link>
          <Link href="/review">{t("nav.review")}</Link>
          <Link href="/cluster">{t("nav.cluster")}</Link>
          <Link href="/eval">{t("nav.eval")}</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <label className="sr-only" htmlFor="role">{t("role.label")}</label>
          <select
            id="role"
            className="bg-ink-2 text-paper rounded-lg px-2 min-h-10"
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
            className="rounded-lg border border-paper px-3 min-h-10 font-bold"
            onClick={() => {
              setCookie("lang", lang === "hi" ? "en" : "hi");
              router.refresh();
            }}
          >
            {lang === "hi" ? "English" : "हिंदी"}
          </button>
        </div>
      </div>
      <p className="text-center text-xs bg-amber text-ink font-semibold py-1">{t("demo.banner")}</p>
    </header>
  );
}
