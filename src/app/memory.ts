import { isBreed, type BreedId } from "../dog/breeds";
import type { WeightUnit } from "../engine/units";
import { COUNTRIES, type Country } from "../lib/lines";

/** What the site remembers between visits. It stays on the device. */
export interface Memory {
  breed: BreedId;
  weight: string;
  weightUnit: WeightUnit;
  country: Country;
}

const KEY = "is-my-dog-ok";

export function recall(): Partial<Memory> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    const memory: Partial<Memory> = {};
    if (isBreed(saved["breed"])) memory.breed = saved["breed"];
    if (typeof saved["weight"] === "string") memory.weight = saved["weight"].slice(0, 6);
    if (saved["weightUnit"] === "kg" || saved["weightUnit"] === "lb") memory.weightUnit = saved["weightUnit"];
    const country = COUNTRIES.find(({ id }) => id === saved["country"]);
    if (country) memory.country = country.id;
    return memory;
  } catch {
    return {};
  }
}

export function remember(memory: Memory): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Storage is blocked or full. The answer matters more.
  }
}
