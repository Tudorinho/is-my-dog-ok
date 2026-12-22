import type { Food } from "./types";

const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** "sultanas" and "sultana" should both match, so a final s is ignored on longer words. */
const stem = (word: string): string => (word.length > 3 ? word.replace(/s$/, "") : word);

function rank(food: Food, words: string[]): number {
  const matches = (text: string) => {
    const parts = plain(text).split(" ");
    return words.every((word) => parts.some((part) => part.startsWith(word)));
  };
  const exact = words.join(" ");
  const isExact = (text: string) => plain(text).split(" ").map(stem).join(" ") === exact;
  if (isExact(food.label)) return 0;
  if (food.aliases.some(isExact)) return 1;
  if (plain(food.label).startsWith(exact)) return 2;
  if (matches(food.label)) return 3;
  if (food.aliases.some(matches)) return 4;
  return matches([food.label, ...food.aliases].join(" ")) ? 5 : -1;
}

/** Best matches first; an empty search returns every food in its original order. */
export function searchFoods<T extends Food>(foods: T[], query: string): T[] {
  const words = plain(query).split(" ").filter(Boolean).map(stem);
  if (words.length === 0) return foods;
  return foods
    .map((food) => ({ food, rank: rank(food, words) }))
    .filter((found) => found.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map((found) => found.food);
}
