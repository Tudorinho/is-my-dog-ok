import { useEffect, useMemo, useReducer } from "react";
import type { FoodEntry } from "../content/schema";
import type { BreedId } from "../dog/breeds";
import { decide } from "../engine/decide";
import { parseAmount, toGrams, toKg, type MassUnit, type WeightUnit } from "../engine/units";
import type { Country } from "../lib/lines";
import { recall, remember } from "./memory";

/** Everything the owner has told us. Numbers stay as typed, so that "2," is not lost while typing. */
export interface Case {
  ready: boolean;
  breed: BreedId;
  food: FoodEntry | null;
  /** What the owner typed when it is not in the list. */
  other: string | null;
  choice: string | null;
  amount: string;
  amountUnknown: boolean;
  amountUnit: MassUnit;
  weight: string;
  weightUnit: WeightUnit;
  unwell: boolean;
  country: Country;
}

type Action = { set: Partial<Omit<Case, "food" | "other">> } | { eat: FoodEntry } | { eatOther: string };

const start = (food: FoodEntry | null): Case => ({
  ready: false,
  breed: "any",
  food,
  other: null,
  choice: null,
  amount: "",
  amountUnknown: false,
  amountUnit: "g",
  weight: "",
  weightUnit: "kg",
  unwell: false,
  country: "all",
});

function reduce(state: Case, action: Action): Case {
  if ("set" in action) return { ...state, ...action.set };
  // A new food is a new question. Only the dog stays the same.
  const fresh = { ...state, choice: null, amount: "", amountUnknown: false };
  if ("eat" in action) {
    return action.eat.id === state.food?.id ? state : { ...fresh, food: action.eat, other: null };
  }
  return { ...fresh, food: null, other: action.eatOther };
}

export function useCase(initialFood: FoodEntry | null) {
  const [state, dispatch] = useReducer(reduce, initialFood, start);
  const { ready, breed, weight, weightUnit, country } = state;

  useEffect(() => dispatch({ set: { ...recall(), ready: true } }), []);
  useEffect(() => {
    if (ready) remember({ breed, weight, weightUnit, country });
  }, [ready, breed, weight, weightUnit, country]);

  const { grams, kg, answer } = useMemo(() => {
    const amount = parseAmount(state.amount);
    const heavy = parseAmount(state.weight);
    const grams = state.amountUnknown ? "unknown" : amount && toGrams(amount, state.amountUnit);
    const kg = heavy && toKg(heavy, state.weightUnit);
    const eaten = state.other === null ? state.food : "unknown";
    return { grams, kg, answer: decide(eaten, { unwell: state.unwell, grams, kg, choice: state.choice }) };
  }, [state]);

  return {
    state,
    grams,
    kg,
    answer,
    set: (change: Partial<Omit<Case, "food" | "other">>) => dispatch({ set: change }),
    eat: (food: FoodEntry) => dispatch({ eat: food }),
    eatOther: (typed: string) => dispatch({ eatOther: typed }),
  };
}
