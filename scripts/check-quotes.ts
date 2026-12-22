/** Checks that every quoted source still says what this site says it says. Run by hand: it needs the network. */
import { readdirSync, readFileSync } from "node:fs";
import { foodSchema } from "../src/content/schema";

const folder = new URL("../src/content/foods/", import.meta.url);
const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  reg: "®",
  deg: "°",
};

/** Only letters and digits count, so that quotation marks, spaces and markup do not. */
const plain = (html: string): string =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => entities[name.toLowerCase()] ?? whole)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

const quotes = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) =>
    foodSchema
      .parse(JSON.parse(readFileSync(new URL(file, folder), "utf8")))
      .sources.map(({ url, quote }) => ({ file, url, quote })),
  );
const pages = new Map<string, string>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** FoodData Central draws its pages in the browser, so its public API is read instead. */
async function readFoodData(url: string): Promise<string> {
  const id = url.match(/food-details\/(\d+)/)?.[1];
  const response = await fetch(`https://api.nal.usda.gov/fdc/v1/food/${id}?api_key=DEMO_KEY`);
  if (!response.ok) return "";
  const food = (await response.json()) as {
    foodNutrients: { amount?: number; nutrient: { name: string; unitName: string } }[];
  };
  return plain(
    food.foodNutrients.map(({ amount, nutrient }) => `${nutrient.name} ${amount} ${nutrient.unitName}`).join(" "),
  );
}

async function read(url: string): Promise<string> {
  if (url.startsWith("https://fdc.nal.usda.gov/")) return readFoodData(url);
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(20_000),
        headers: { "User-Agent": "source-check/1.0" },
      });
      if (response.ok) return plain(await response.text());
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (attempt === 3) {
        console.log(`${error instanceof Error ? error.message : String(error)}: ${url}`);
        return "";
      }
      await wait(1500 * attempt);
    }
  }
}

// Different sites at the same time, but one page at a time from each, to be polite.
const sites = Map.groupBy([...new Set(quotes.map(({ url }) => url))], (url) => new URL(url).host);
await Promise.all(
  [...sites.values()].map(async (urls) => {
    for (const url of urls) {
      pages.set(url, await read(url));
      await wait(250);
    }
  }),
);

const unread = quotes.filter(({ url }) => !pages.get(url));
const changed = quotes.filter(({ url, quote }) => pages.get(url) && !pages.get(url)?.includes(plain(quote)));
for (const { file, url, quote } of unread) console.log(`COULD NOT OPEN ${file}: “${quote}” ${url}`);
for (const { file, url, quote } of changed) console.log(`NOT ON THE PAGE ${file}: “${quote}” ${url}`);
console.log(
  `${quotes.length - unread.length - changed.length} of ${quotes.length} quotes found, ${unread.length} to check by hand.`,
);
process.exitCode = changed.length ? 1 : 0;
