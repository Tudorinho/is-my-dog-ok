import { getCollection } from "astro:content";
import type { FoodEntry } from "../content/schema";
import { GROUPS } from "./groups";

/** For lists: "a sock" becomes "Sock". */
export const listName = ({ label }: { label: string }): string => {
  const name = label.replace(/^(an?|my) /, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const order = Object.keys(GROUPS);

/** Every entry, by group and then by name. */
export async function allFoods(): Promise<FoodEntry[]> {
  const entries = await getCollection("foods");
  return entries
    .map(({ id, data }) => ({ ...data, id }))
    .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || listName(a).localeCompare(listName(b)));
}
