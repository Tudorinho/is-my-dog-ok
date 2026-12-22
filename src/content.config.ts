import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { foodSchema } from "./content/schema";

export const collections = {
  foods: defineCollection({ loader: glob({ pattern: "*.json", base: "./src/content/foods" }), schema: foodSchema }),
};
