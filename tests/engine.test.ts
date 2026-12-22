import { describe, expect, it } from "vitest";
import { decide } from "../src/engine/decide";
import { searchFoods } from "../src/engine/search";
import type { Details, Food } from "../src/engine/types";
import { parseAmount, toGrams, toKg } from "../src/engine/units";

const food = (id: string, rule: Food["rule"], aliases: string[] = []): Food => ({ id, label: id, aliases, rule });
const dark = food("dark-chocolate", { kind: "dose", mgPerGram: 5.6 });
const grapes = food("grapes", { kind: "fixed", verdict: "now" });
const homework = food("homework", {
  kind: "choice",
  options: [
    { id: "page", label: "a page or two", verdict: "watch" },
    { id: "unknown", label: "I don’t know how much", verdict: "today" },
  ],
});
const details = (over: Partial<Details> = {}): Details => ({
  unwell: false,
  grams: null,
  kg: null,
  choice: null,
  ...over,
});

describe("decide", () => {
  it("works out the example from the design", () => {
    const answer = decide(dark, details({ grams: 40, kg: 12 }));
    expect(answer).toMatchObject({ verdict: "today", reason: "dose" });
    expect(answer?.mgPerKg).toBeCloseTo(18.67, 2);
  });

  it.each([
    [9.99, "watch"],
    [10, "today"],
    [19.99, "today"],
    [20, "now"],
    [200, "now"],
  ])("puts %s mg/kg in the right band", (dose, verdict) => {
    const oneToOne = food("x", { kind: "dose", mgPerGram: 1 });
    expect(decide(oneToOne, details({ grams: dose, kg: 1 }))?.verdict).toBe(verdict);
  });

  it("does not lose a band to rounding", () => {
    // 5.6 × 25 / 7 is 20, but floating point gives 19.999999999999996 or 20 depending on the order.
    expect(decide(dark, details({ grams: 25, kg: 7 }))?.verdict).toBe("now");
  });

  it("assumes the worst when the amount is unknown, even without a weight", () => {
    expect(decide(dark, details({ grams: "unknown" }))).toEqual({ verdict: "now", reason: "unknown-amount" });
  });

  it.each([
    { grams: null, kg: 12 },
    { grams: 40, kg: null },
    { grams: 0, kg: 12 },
    { grams: 40, kg: 0 },
    { grams: Number.NaN, kg: 12 },
    { grams: 40, kg: -3 },
  ])("gives no answer for %o", (input) => {
    expect(decide(dark, details(input))).toBeNull();
  });

  it("puts signs before everything else", () => {
    for (const eaten of [null, "unknown", dark, grapes, homework] as const) {
      expect(decide(eaten, details({ unwell: true }))).toEqual({ verdict: "now", reason: "unwell" });
    }
  });

  it("never treats an unknown food as harmless", () => {
    expect(decide("unknown", details())).toEqual({ verdict: "today", reason: "unknown-food" });
  });

  it("answers fixed foods at once, and choices once they are made", () => {
    expect(decide(grapes, details())).toEqual({ verdict: "now", reason: "fixed" });
    expect(decide(homework, details())).toBeNull();
    expect(decide(homework, details({ choice: "page" }))).toEqual({ verdict: "watch", reason: "choice" });
    expect(decide(homework, details({ choice: "something-else" }))).toBeNull();
  });

  it("says nothing before a food is chosen", () => {
    expect(decide(null, details({ grams: 40, kg: 12 }))).toBeNull();
  });
});

describe("units", () => {
  it.each([
    ["40", 40],
    [" 2.5 ", 2.5],
    ["2,5", 2.5],
    [".5", 0.5],
  ])("reads %o", (text, value) => expect(parseAmount(text)).toBe(value));

  it.each(["", "0", "-3", "abc", "1,000.5", "12kg", "1e5", "1,000"])("does not guess at %o", (text) =>
    expect(parseAmount(text)).toBeNull(),
  );

  it("converts ounces and pounds", () => {
    expect(toGrams(1, "oz")).toBeCloseTo(28.35, 2);
    expect(toKg(12, "lb")).toBeCloseTo(5.44, 2);
    expect(toGrams(7, "g")).toBe(7);
    expect(toKg(7, "kg")).toBe(7);
  });
});

describe("searchFoods", () => {
  const foods = [
    food("chocolate-spread", { kind: "dose", mgPerGram: 2.3 }, ["Nutella", "hazelnut spread"]),
    food("raisins", grapes.rule, ["sultanas", "currants"]),
    food("ibuprofen", grapes.rule, ["Advil", "Nurofen"]),
    food("jalapeño", grapes.rule),
  ];
  const ids = (query: string) => searchFoods(foods, query).map((found) => found.id);

  it("knows everyday words, whatever the case, accents or plural", () => {
    expect(ids("nutella")).toEqual(["chocolate-spread"]);
    expect(ids("SULTANA")).toEqual(["raisins"]);
    expect(ids("sultanas")).toEqual(["raisins"]);
    expect(ids("raisin")).toEqual(["raisins"]);
    expect(ids("advil ")).toEqual(["ibuprofen"]);
    expect(ids("jalapeno")).toEqual(["jalapeño"]);
  });

  it("matches words in any order and puts names before other words", () => {
    expect(ids("spread hazelnut")).toEqual(["chocolate-spread"]);
    const both = [food("trail mix", grapes.rule, ["nuts"]), food("nuts", grapes.rule)];
    expect(searchFoods(both, "nuts")[0]?.id).toBe("nuts");
  });

  it("returns everything for an empty search and nothing for nonsense", () => {
    expect(ids(" ")).toHaveLength(4);
    expect(ids("qwerty")).toEqual([]);
  });
});
