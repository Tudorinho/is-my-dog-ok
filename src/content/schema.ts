import { z } from "astro/zod";
import { VERDICTS } from "../engine/types";

const text = z.string().trim().min(1);
const verdict = z.enum(VERDICTS);

/** Every entry must say where its verdict comes from. The build fails if anything here is missing. */
export const foodSchema = z.strictObject({
  label: text,
  aliases: z.array(text),
  group: z.enum(["food", "poison", "object"]),
  rule: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("fixed"), verdict }),
    z.strictObject({
      kind: z.literal("choice"),
      options: z.array(z.strictObject({ id: text, label: text, verdict, why: text })).min(2),
    }),
    z.strictObject({ kind: z.literal("dose"), mgPerGram: z.number().positive() }),
  ]),
  why: text,
  signs: text,
  /** Null when the source does not say. */
  onset: text.nullable(),
  sources: z.array(z.strictObject({ title: text, url: z.url(), quote: text, checked: z.iso.date() })).min(1),
});

export type FoodEntry = z.infer<typeof foodSchema> & { id: string };
