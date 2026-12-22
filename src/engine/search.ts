import type { Food, Rule, Verdict } from "./types";
import { VERDICTS } from "./types";

const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** "sultanas" and "sultana" should both match, so a final s is ignored on longer words. */
const stem = (word: string): string => (word.length > 3 ? word.replace(/s$/, "") : word);

const FILLER = new Set(
  "a an and the of my his her some with one two few lot bit piece pieces bite bag box ate eaten dog little whole".split(
    " ",
  ),
);

function wordsOf(query: string): string[] {
  const all = plain(query).split(" ").filter(Boolean);
  const telling = all.filter((word) => !FILLER.has(word));
  return (telling.length ? telling : all).map(stem);
}

/** Letters to add, drop, change or swap to turn one word into the other. */
function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)),
  );
  const at = (i: number, j: number) => rows[i]?.[j] ?? Infinity;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      const swapped = a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? at(i - 2, j - 2) + 1 : Infinity;
      rows[i]![j] = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + same, swapped);
    }
  }
  return at(a.length, b.length);
}

const typos = (word: string): number => (word.length >= 8 ? 2 : word.length >= 5 ? 1 : 0);

function urgency(rule: Rule): number {
  const verdicts: Verdict[] =
    rule.kind === "fixed" ? [rule.verdict] : rule.kind === "choice" ? rule.options.map((o) => o.verdict) : ["now"];
  return Math.max(...verdicts.map((verdict) => VERDICTS.indexOf(verdict)));
}

function rank(food: Food, words: string[]): number {
  const exact = words.join(" ");
  const isExact = (text: string) => wordsOf(text).join(" ") === exact;
  const matches = (text: string) => {
    const parts = plain(text).split(" ");
    return words.every((word) => parts.some((part) => part.startsWith(word)));
  };
  if (isExact(food.label)) return 0;
  if (food.aliases.some(isExact)) return 1;
  if (plain(food.label).startsWith(exact)) return 2;
  if (matches(food.label)) return 3;
  if (food.aliases.some(matches)) return 4;
  return matches([food.label, ...food.aliases].join(" ")) ? 5 : -1;
}

/** How many of the words are close to one of the food's own words, allowing for typing mistakes. */
function closeness(food: Food, words: string[]): number {
  const parts = [food.label, ...food.aliases].flatMap(wordsOf).filter((part) => part.length > 2);
  const close = (word: string) =>
    word.length > 2 && parts.some((part) => part.startsWith(word) || distance(word, part) <= typos(word));
  return words.filter(close).length;
}

/**
 * Best matches first; an empty search returns every food in its original order. When nothing matches every
 * word, foods that match some of them come back instead, the most urgent first: "raisin loaf" must find raisins.
 */
export function searchFoods<T extends Food>(foods: T[], query: string): T[] {
  const words = wordsOf(query);
  if (words.length === 0) return foods;

  const found = foods.map((food) => ({ food, rank: rank(food, words) })).filter((match) => match.rank >= 0);
  if (found.length) return found.sort((a, b) => a.rank - b.rank).map((match) => match.food);

  return foods
    .map((food) => ({ food, close: closeness(food, words), urgency: urgency(food.rule) }))
    .filter((match) => match.close > 0)
    .sort((a, b) => b.urgency - a.urgency || b.close - a.close)
    .map((match) => match.food);
}
