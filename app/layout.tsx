import type { Metadata } from "next";
import { IBM_Plex_Mono, Kalam, Mukta } from "next/font/google";
import "./globals.css";
import { MESSAGES, getT } from "@/lib/i18n";
import { getRole } from "@/lib/role";
import { I18nProvider } from "@/components/i18n-client";
import { Header } from "@/components/header";

const mukta = Mukta({ variable: "--font-mukta", subsets: ["devanagari", "latin"], weight: ["400", "700"] });
const kalam = Kalam({ variable: "--font-kalam", subsets: ["devanagari", "latin"], weight: ["400", "700"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400"], preload: false });

export const metadata: Metadata = {
  title: "Ustaad — उस्ताद",
  description: "Turn a master's narrated demo into a Hindi tutor, a step-by-step skill test and a verifiable credential.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getT();
  const role = await getRole();
  return (
    <html lang={lang} className={`${mukta.variable} ${kalam.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <I18nProvider lang={lang} messages={MESSAGES[lang]}>
          <Header role={role} />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">{children}</main>
        </I18nProvider>
      </body>
    </html>
  );
}
