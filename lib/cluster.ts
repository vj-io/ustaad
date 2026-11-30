import { SEEDED_SOPS } from "./sops";

export const SYNTHETIC_ORGS = [
  { id: "o1", name: "Malwa Auto Components (synthetic)", place: "Pithampur" },
  { id: "o2", name: "Narmada Forgings (synthetic)", place: "Pithampur" },
  { id: "o3", name: "Sanwer Road Engineering Works (synthetic)", place: "Sanwer Road" },
  { id: "o4", name: "Dewas Polymers (synthetic)", place: "Dewas" },
  { id: "o5", name: "Kshipra Fabricators (synthetic)", place: "Dewas" },
];

export interface HeatCell {
  org: string;
  place: string;
  task: string;
  task_hi: string;
  pass_rate: number;
  n: number;
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic synthetic assessment history: same numbers on every request and deploy. */
export function heatmap(seed = 2026): HeatCell[] {
  const rand = mulberry32(seed);
  return SYNTHETIC_ORGS.flatMap((o) =>
    SEEDED_SOPS.map((s) => {
      const n = 8 + Math.floor(rand() * 33);
      const p = 0.35 + rand() * 0.6;
      let pass = 0;
      for (let i = 0; i < n; i++) if (rand() < p) pass++;
      return { org: o.name, place: o.place, task: s.name_en, task_hi: s.name_hi, pass_rate: pass / n, n };
    }),
  );
}
