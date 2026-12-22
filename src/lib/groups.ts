import type { FoodEntry } from "../content/schema";

export const GROUPS: Record<FoodEntry["group"], string> = {
  food: "Food and drink",
  poison: "Medicines and poisons",
  object: "Things around the house",
};
