/** Writes every entry with its verdict and the words of its source, for one person to read and approve. */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { foodSchema } from "../src/content/schema";

const folder = new URL("../src/content/foods/", import.meta.url);
const names = { watch: "Watch him", today: "Call today", now: "**Call now**" };
const cell = (text: string) => text.replaceAll("|", "\\|").replaceAll("\n", " ");

const rows = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .map((file) => {
    const { label, rule, why, sources } = foodSchema.parse(JSON.parse(readFileSync(new URL(file, folder), "utf8")));
    const verdict =
      rule.kind === "fixed"
        ? names[rule.verdict]
        : rule.kind === "dose"
          ? `By dose, ${rule.mgPerGram} mg per gram`
          : rule.options.map((option) => `${option.label}: ${names[option.verdict]}`).join("<br>");
    const quotes = sources.map(({ quote, title, url }) => `“${quote}” [${title}](${url})`).join("<br>");
    return `| ${cell(label)} | ${cell(verdict)} | ${cell(why)} | ${cell(quotes)} |`;
  });

writeFileSync(
  new URL("../review-table.md", import.meta.url),
  [
    "# Review table",
    "",
    "| He ate | Answer | What we say | What the source says |",
    "|---|---|---|---|",
    ...rows,
    "",
  ].join("\n"),
);
console.log(`${rows.length} entries written to review-table.md`);
