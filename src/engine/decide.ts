import type { Answer, Details, Food, Verdict } from "./types";

/**
 * Methylxanthines (theobromine and caffeine) in mg per kg of dog, from the Merck Veterinary Manual:
 * mild signs from 20, effects on the heart from 40, seizures from 60. "today" starts at half the first
 * mark, as a safety margin.
 */
export const DOSE = { today: 10, now: 20, heart: 40, seizures: 60 } as const;

const isAmount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

/** Rounded far below anything that matters, so that 19.999999999999996 counts as 20. */
export const doseOf = (grams: number, mgPerGram: number, kg: number): number =>
  Math.round(((grams * mgPerGram) / kg) * 1e6) / 1e6;

export function verdictFor(mgPerKg: number): Verdict {
  if (mgPerKg >= DOSE.now) return "now";
  return mgPerKg >= DOSE.today ? "today" : "watch";
}

/** The only place where a verdict is made. Null means that something is still missing. */
export function decide(food: Food | "unknown" | null, details: Details): Answer | null {
  if (details.unwell) return { verdict: "now", reason: "unwell" };
  if (food === null) return null;
  if (food === "unknown") return { verdict: "today", reason: "unknown-food" };

  const { rule } = food;
  if (rule.kind === "fixed") return { verdict: rule.verdict, reason: "fixed" };
  if (rule.kind === "choice") {
    const chosen = rule.options.find((option) => option.id === details.choice);
    return chosen ? { verdict: chosen.verdict, reason: "choice" } : null;
  }

  if (details.grams === "unknown") return { verdict: "now", reason: "unknown-amount" };
  if (!isAmount(details.grams) || !isAmount(details.kg)) return null;
  const mgPerKg = doseOf(details.grams, rule.mgPerGram, details.kg);
  return { verdict: verdictFor(mgPerKg), reason: "dose", mgPerKg };
}
