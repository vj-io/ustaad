import { notFound } from "next/navigation";
import { getApprovedSop } from "@/lib/data";
import { getLang } from "@/lib/i18n";
import { DEMO_MESSAGES } from "@/lib/demo-tour";
import { DemoTour } from "@/components/demo/demo-tour";
import "./demo.css";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return { title: `${DEMO_MESSAGES.hi.title} / ${DEMO_MESSAGES.en.title}` };
}

export default async function DemoPage() {
  const lang = await getLang();
  const sop = await getApprovedSop("caliper");
  if (!sop) notFound();
  return <DemoTour sop={sop} lang={lang} />;
}
