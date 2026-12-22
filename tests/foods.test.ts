import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { foodSchema, type FoodEntry } from "../src/content/schema";
import { decide } from "../src/engine/decide";
import { searchFoods } from "../src/engine/search";
import { VERDICTS, type Details } from "../src/engine/types";

const folder = new URL("../src/content/foods/", import.meta.url);
const foods: FoodEntry[] = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({
    ...foodSchema.parse(JSON.parse(readFileSync(new URL(file, folder), "utf8"))),
    id: file.replace(".json", ""),
  }));

const nothing: Details = { unwell: false, grams: null, kg: null, choice: null };
const urgency = (food: FoodEntry, details: Partial<Details>) =>
  VERDICTS.indexOf(decide(food, { ...nothing, ...details })?.verdict ?? "watch");
const words = (food: FoodEntry) =>
  [
    food.why,
    food.signs,
    food.onset ?? "",
    ...(food.rule.kind === "choice" ? food.rule.options.map((o) => o.why) : []),
  ].join(" ");

describe("the list", () => {
  it("has entries, and no word that leads to two of them", () => {
    expect(foods.length).toBeGreaterThan(25);
    const names = foods.flatMap((food) => [food.label, ...food.aliases]).map((name) => name.toLowerCase());
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  it("does not use an address that belongs to another page", () => {
    expect(
      foods.map((food) => food.id).filter((id) => ["foods", "sources", "about", "404", "index"].includes(id)),
    ).toEqual([]);
  });

  it.each([
    ["nutella", "chocolate-spread"],
    ["dark choc", "dark-chocolate"],
    ["chocolate", "unknown-chocolate"],
    ["chocolate bar", "unknown-chocolate"],
    ["a grape", "grapes"],
    ["raisin loaf", "raisins"],
    ["rasins", "raisins"],
    ["ibuprofin", "ibuprofen"],
    ["avacado", "avocado"],
    ["guacamole", "onion"],
    ["pot", "cannabis"],
    ["steak bone", "cooked-bone"],
    ["christmas cake", "raisins"],
    ["advil", "ibuprofen"],
    ["tylenol", "paracetamol"],
    ["gum", "xylitol"],
    ["sultanas", "raisins"],
    ["vape", "nicotine"],
    ["weed", "cannabis"],
    ["homework", "homework"],
  ])("finds %s", (query, id) => expect(searchFoods(foods, query)[0]?.id).toBe(id));
});

it("never offers a mild answer first for words it only half understands", () => {
  for (const query of ["choclate", "onion bread", "lamb bones", "moldy bread", "some raisin toast"]) {
    const first = searchFoods(foods, query)[0];
    expect(first && urgency(first, { choice: "unknown", grams: "unknown" }), query).toBe(VERDICTS.indexOf("now"));
  }
  expect(searchFoods(foods, "berries").map((food) => food.id)).not.toContain("berries");
  expect(searchFoods(foods, "granite")).toEqual([]);
});

describe.each(foods.map((food) => [food.id, food] as const))("%s", (_, food) => {
  it("is urgent when he is already unwell", () => {
    expect(decide(food, { ...nothing, unwell: true })?.verdict).toBe("now");
  });

  it("never gets milder with more food or a lighter dog", () => {
    if (food.rule.kind !== "dose") return;
    const amounts = [1, 5, 10, 25, 50, 100, 200, 500, 2000];
    const weights = [80, 40, 25, 10, 5, 2, 1];
    for (const kg of weights) {
      const verdicts = amounts.map((grams) => urgency(food, { grams, kg }));
      expect(verdicts).toEqual([...verdicts].sort());
    }
    for (const grams of amounts) {
      const verdicts = weights.map((kg) => urgency(food, { grams, kg }));
      expect(verdicts).toEqual([...verdicts].sort());
    }
    expect(urgency(food, { grams: "unknown" })).toBe(VERDICTS.indexOf("now"));
  });

  it("treats “I don’t know” as the worst choice", () => {
    if (food.rule.kind !== "choice") return;
    const worst = Math.max(...food.rule.options.map((option) => VERDICTS.indexOf(option.verdict)));
    expect(food.rule.options.at(-1)?.id).toBe("unknown");
    expect(urgency(food, { choice: "unknown" })).toBe(worst);
  });

  it("never promises that he is fine, and never gives treatment advice", () => {
    expect(words(food)).not.toMatch(
      /\b(is safe|are safe|harmless|nothing to worry|make him (vomit|sick)|induce|peroxide|charcoal|milk to)\b/i,
    );
  });

  it("completes the sentence", () => {
    expect(food.label).not.toMatch(/[.,]$/);
    expect(food.why).toMatch(/[.]$/);
    expect(food.signs).toMatch(/[.]$/);
  });
});
