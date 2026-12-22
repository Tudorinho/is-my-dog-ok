/** From mildest to most urgent. None of them means that something is safe. */
export const VERDICTS = ["watch", "today", "now"] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface Choice {
  id: string;
  /** Continues the sentence, for example "a page or two". */
  label: string;
  verdict: Verdict;
}

export type Rule =
  { kind: "fixed"; verdict: Verdict } | { kind: "choice"; options: Choice[] } | { kind: "dose"; mgPerGram: number };

export interface Food {
  id: string;
  /** Completes "He ate …", for example "dark chocolate". */
  label: string;
  /** Other words people search for. */
  aliases: string[];
  rule: Rule;
}

export interface Details {
  unwell: boolean;
  grams: number | "unknown" | null;
  kg: number | null;
  choice: string | null;
}

export interface Answer {
  verdict: Verdict;
  reason: "unwell" | "unknown-food" | "unknown-amount" | "fixed" | "choice" | "dose";
  mgPerKg?: number;
}
