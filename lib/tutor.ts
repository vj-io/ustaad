import { tokens } from "./narration";

import type { Step } from "./schemas";

const QUESTION_WORDS = new Set(["कैसे", "क्या", "कहाँ", "कहां", "कब", "करें", "करना", "चाहिए", "होनी", "होना", "कितना", "how", "what", "where", "when", "should", "do", "is"].map((w) => tokens(w, true)[0] ?? w));

const INJURY = ["चोट", "खून", "जल गया", "जला", "कट गया", "दर्द", "बेहोश", "घाव", "injury", "injured", "hurt", "bleeding", "blood", "burn", "pain", "cut my", "faint"];
export const SUPERVISOR_HI = "सुपरवाइज़र से तुरंत संपर्क करें";
export const SUPERVISOR_EN = "Contact your supervisor immediately";

export function isInjuryQuestion(q: string): boolean {
  const s = q.toLowerCase();
  return INJURY.some((w) => s.includes(w));
}

function docTokens(s: Step): string[] {
  return tokens([s.title_hi, s.title_en, s.quote, s.acceptance, ...(s.keywords ?? []), ...s.tools].join(" "), true);
}

/** BM25 over the approved SOP's steps. Returns the best step, or null when nothing overlaps. */
export function retrieve(question: string, steps: Step[]): { step: Step; score: number } | null {
  const q = [...new Set(tokens(question, true))].filter((t) => !QUESTION_WORDS.has(t));
  const docs = steps.map(docTokens);
  const avg = docs.reduce((a, d) => a + d.length, 0) / Math.max(docs.length, 1);
  const k1 = 1.2;
  const b = 0.75;
  let best: { step: Step; score: number } | null = null;
  steps.forEach((step, i) => {
    const d = docs[i];
    let score = 0;
    for (const t of q) {
      const tf = d.filter((x) => x === t || (t.length >= 3 && x.startsWith(t))).length;
      if (!tf) continue;
      const df = docs.filter((dd) => dd.some((x) => x === t || (t.length >= 3 && x.startsWith(t)))).length;
      const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
      score += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avg));
    }
    if (score > 0 && (!best || score > best.score)) best = { step, score };
  });
  return best;
}

/** Answer composed only from the retrieved step; 60 words or fewer. */
export function composeAnswer(step: Step, index: number, lang: "hi" | "en"): string {
  const text =
    lang === "hi"
      ? `चरण ${index + 1}: ${step.title_hi}। उस्ताद कहते हैं: “${step.quote}”${step.safety_critical ? " यह सुरक्षा का ज़रूरी चरण है।" : ""}`
      : `Step ${index + 1}: ${step.title_en}. Check: ${step.acceptance}. The master says: “${step.quote}”${step.safety_critical ? " This is a safety-critical step." : ""}`;
  const words = text.split(/\s+/);
  return words.length <= 60 ? text : `${words.slice(0, 59).join(" ")}…`;
}
