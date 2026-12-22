export type MassUnit = "g" | "oz";
export type WeightUnit = "kg" | "lb";

/**
 * Reads a typed number, with a point or a comma for decimals. Anything unclear is null, never a guess:
 * "1,000" could be one or a thousand.
 */
export function parseAmount(text: string): number | null {
  const typed = text.trim();
  if (!/^(\d+([.,]\d{1,2})?|[.,]\d{1,2})$/.test(typed)) return null;
  const value = Number(typed.replace(",", "."));
  return value > 0 ? value : null;
}

export const toGrams = (value: number, unit: MassUnit): number => (unit === "oz" ? value * 28.349523125 : value);
export const toKg = (value: number, unit: WeightUnit): number => (unit === "lb" ? value * 0.45359237 : value);

/** For owners who do not know the weight. Each size counts as its lightest dog. */
export const SIZES = [
  { id: "tiny", label: "Tiny, 2 to 5 kg (4 to 11 lb)", kg: 2 },
  { id: "small", label: "Small, 5 to 10 kg (11 to 22 lb)", kg: 5 },
  { id: "medium", label: "Medium, 10 to 25 kg (22 to 55 lb)", kg: 10 },
  { id: "large", label: "Large, over 25 kg (55 lb)", kg: 25 },
] as const;

export const AMOUNTS = [
  { id: "square", label: "A square, 10 g", grams: 10 },
  { id: "bar", label: "A 100 g bar", grams: 100 },
  { id: "big-bar", label: "A 200 g bar", grams: 200 },
] as const;
