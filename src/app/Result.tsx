import { useEffect, useState, type ReactNode } from "react";
import { BREEDS } from "../dog/breeds";
import { DOSE } from "../engine/decide";
import type { Answer } from "../engine/types";
import { COUNTRIES, LINES, VET_SEARCH } from "../lib/lines";
import { Dropdown } from "./Dropdown";
import type { useCase } from "./useCase";

type Model = ReturnType<typeof useCase>;

const TITLES = { watch: "Watch him", today: "Call your vet today", now: "Call now" };
export const NOTE =
  "This information comes from published sources but has not been verified by a vet. It does not replace one. If you are worried, call.";

/** Rounded down, so that the number shown never reaches a limit that the dose has not. */
const number = (value: number) => (Math.floor(value * 10) / 10).toLocaleString("en", { minimumFractionDigits: 1 });

function explain({ verdict, reason, mgPerKg = 0 }: Answer, { state }: Model): string {
  switch (reason) {
    case "unwell":
      return "He is showing signs, so do not wait, whatever he ate.";
    case "unknown-food":
      return `We don’t know ${state.other === "something else" ? "this one" : `“${state.other}”`}, so we can’t say how urgent it is. Don’t wait for signs. Call and ask.`;
    case "unknown-amount":
      return "Without the amount, we have to assume it was too much.";
    case "choice":
      return (
        (state.food?.rule.kind === "choice" && state.food.rule.options.find((o) => o.id === state.choice)?.why) || ""
      );
    case "dose": {
      const dose = `That is ${number(mgPerKg)} mg of stimulants for each kilo of dog.`;
      if (verdict === "now") return `${dose} Signs of poisoning can start at ${DOSE.now}.`;
      if (verdict === "today") return `${dose} That is close to ${DOSE.now}, where mild signs start.`;
      return `${dose} Mild signs start at about ${DOSE.now}.`;
    }
    case "fixed":
      return state.food?.why ?? "";
  }
}

/** What is still missing before there can be an answer. */
function missing({ state, grams, kg }: Model): string {
  const rule = state.food?.rule;
  if (!rule) return "Choose what he ate and you will see how urgent it is, and who to call.";
  if (rule.kind === "choice") return "One more thing: choose what fits best in the sentence.";
  if ((state.amount.trim() && !grams) || (state.weight.trim() && !kg))
    return "Type each number on its own, such as 12 or 2.5.";
  if (!grams && !kg) return "Add how much he ate and what he weighs.";
  return grams ? "Add what he weighs." : "Add how much he ate.";
}

const Heading = ({ children }: { children: ReactNode }) => (
  <h3 className="mb-1 font-display text-2xl font-normal">{children}</h3>
);

function Calls({
  country,
  onCountry,
}: {
  country: Model["state"]["country"];
  onCountry: (id: typeof country) => void;
}) {
  const lines = LINES.filter((line) => country === "all" || line.country === country);
  return (
    <div className="mt-6">
      <fieldset className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
        <legend className="sr-only">Where are you?</legend>
        {COUNTRIES.map(({ id, label }) => (
          <label key={id} className="flex cursor-pointer items-center gap-2 py-1">
            <input
              type="radio"
              name="country"
              checked={country === id}
              onChange={() => onCountry(id)}
              className="size-4 accent-ink"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <ul className="grid gap-3 sm:grid-cols-2">
        {lines.map((line) => (
          <li key={line.tel}>
            <a href={`tel:${line.tel}`} className="block h-full rounded-xl bg-action px-5 py-3.5 text-cream">
              <span className="block text-base">{line.name}</span>
              <span className="block text-2xl font-bold whitespace-nowrap">{line.number}</span>
              <span className="block text-base">{line.fee}</span>
            </a>
          </li>
        ))}
        <li>
          <a
            href={VET_SEARCH}
            target="_blank"
            rel="noreferrer"
            className="block h-full rounded-xl px-5 py-3.5 ring-2 ring-ink ring-inset"
          >
            <span className="block text-base">Your own vet, or</span>
            <span className="block text-xl font-bold">Find a vet near me</span>
            <span className="block text-base">Opens a map in a new tab</span>
          </a>
        </li>
      </ul>
    </div>
  );
}

const WHEN = ["just now", "in the last two hours", "earlier today", "yesterday or before"];

/** A short text to read out, so that nobody has to think on the phone. */
function Tell({ model }: { model: Model }) {
  const { state, grams, set } = model;
  const [when, setWhen] = useState("");
  const [extra, setExtra] = useState("");
  const [copied, setCopied] = useState<"" | "Copied" | "Could not copy. Select the text instead.">("");
  const breed: { name: string; spoken?: string } = BREEDS[state.breed];
  const measured = state.food?.rule.kind === "dose" && typeof grams === "number";
  const chosen = state.food?.rule.kind === "choice" && state.food.rule.options.find((o) => o.id === state.choice);
  const eaten = state.food?.label ?? (state.other === "something else" ? null : state.other);

  let text = `My ${breed.spoken ?? breed.name} `;
  if (state.unwell) text += "is unwell. He ";
  text += eaten ? `ate ${measured ? `about ${state.amount} ${state.amountUnit} of ` : ""}${eaten}` : "ate something";
  if (chosen && chosen.id !== "unknown") text += `, ${chosen.label}`;
  if (!measured && extra.trim()) text += ` (${extra.trim()})`;
  text += `${when ? ` ${when}` : ""}.`;
  if (state.weight.trim()) text += ` He weighs ${state.weight.trim()} ${state.weightUnit}.`;

  const field = "rounded-lg border-2 border-ink/50 bg-white/60 px-3 py-2";
  return (
    <section>
      <Heading>Tell them</Heading>
      <p className="text-xl leading-snug" data-testid="tell">
        “{text}”
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-base">
        <Dropdown
          label="When he ate it"
          value={when}
          options={WHEN.map((option) => ({ id: option, label: option.charAt(0).toUpperCase() + option.slice(1) }))}
          onPick={setWhen}
          className={field}
        >
          {when ? when.charAt(0).toUpperCase() + when.slice(1) : "When?"}
        </Dropdown>
        {!measured && (
          <input
            aria-label="How much he ate, for the call"
            placeholder="How much?"
            maxLength={40}
            value={extra}
            onChange={(event) => setExtra(event.target.value)}
            className={`${field} w-32 placeholder:text-ink`}
          />
        )}
        {state.food?.rule.kind !== "dose" && (
          <input
            aria-label={`His weight in ${state.weightUnit === "kg" ? "kilograms" : "pounds"}, for the call`}
            placeholder="Weight"
            inputMode="decimal"
            maxLength={6}
            value={state.weight}
            onChange={(event) => set({ weight: event.target.value })}
            className={`${field} w-24 placeholder:text-ink`}
          />
        )}
        {state.food?.rule.kind !== "dose" && (
          <Dropdown
            label="Unit for his weight"
            value={state.weightUnit}
            options={["kg", "lb"].map((unit) => ({ id: unit, label: unit }))}
            onPick={(unit) => set({ weightUnit: unit === "lb" ? "lb" : "kg" })}
            className={field}
          >
            {state.weightUnit}
          </Dropdown>
        )}
        <button
          type="button"
          className="px-2 py-2 underline underline-offset-4"
          onClick={() => {
            const done = navigator.clipboard?.writeText(text) ?? Promise.reject(new Error("No clipboard"));
            done.then(
              () => setCopied("Copied"),
              () => setCopied("Could not copy. Select the text instead."),
            );
          }}
        >
          Copy
        </button>
        <span role="status">{copied}</span>
      </div>
    </section>
  );
}

const SCALE = 80;
const MARKS = [
  { at: DOSE.now, label: "mild signs" },
  { at: DOSE.heart, label: "heart" },
  { at: DOSE.seizures, label: "seizures" },
];

function DoseScale({ mgPerKg }: { mgPerKg: number }) {
  return (
    <figure>
      <figcaption className="mb-4 text-base">Stimulants, in mg for each kilo of dog. The dot is him.</figcaption>
      <div className="relative h-3.5 rounded-full bg-linear-[90deg,#fff_25%,#eb9a5b_25%_50%,#c4532f_50%_75%,var(--color-ink)_75%]">
        <span
          className="absolute top-1/2 size-7 -translate-1/2 rounded-full border-[5px] border-white bg-ink ring-2 ring-ink"
          style={{ left: `${Math.min(98, Math.max(2, (mgPerKg / SCALE) * 100))}%` }}
        />
      </div>
      <ul className="relative mt-3 h-12 text-sm leading-tight sm:text-base">
        {MARKS.map(({ at, label }) => (
          <li key={at} className="absolute -translate-x-1/2 text-center" style={{ left: `${(at / SCALE) * 100}%` }}>
            <b className="block">{at}</b> {label}
          </li>
        ))}
      </ul>
    </figure>
  );
}

const WEIGHTS = [2, 5, 10, 20, 30, 40];

/** The same rule for other dogs. Amounts are rounded down, to the careful side. */
function DoseTable({ label, mgPerGram }: { label: string; mgPerGram: number }) {
  const from = (dose: number, kg: number) => {
    const grams = Math.floor(Math.round(((dose * kg) / mgPerGram) * 1e6) / 1e6);
    return grams < 1 ? "any amount" : `${grams.toLocaleString("en")} g`;
  };
  return (
    <section className="max-w-2xl">
      <Heading>How much {label} is too much?</Heading>
      <table className="mt-2 w-full text-left tabular-nums">
        <thead>
          <tr className="border-b-2 border-ink">
            <th className="py-2 pr-3">His weight</th>
            <th className="py-2 pr-3">Call your vet from</th>
            <th className="py-2">Call now from</th>
          </tr>
        </thead>
        <tbody>
          {WEIGHTS.map((kg) => (
            <tr key={kg} className="border-b border-ink/25">
              <th scope="row" className="py-2 font-medium">
                {kg} kg ({Math.floor(kg / 0.45359237)} lb)
              </th>
              <td>{from(DOSE.today, kg)}</td>
              <td>{from(DOSE.now, kg)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function useSettled(text: string): string {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 900);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}

export function Result({ model }: { model: Model }) {
  const { state, answer, set } = model;
  const { food } = state;
  const title = answer && (answer.reason === "unknown-food" ? "Call your vet and ask" : TITLES[answer.verdict]);

  // Read out only once the typing stops, so that half a number is never announced as an answer.
  const spoken = useSettled(answer ? `${title}. ${explain(answer, model)}` : missing(model));

  return (
    <section aria-label="Answer" className="flex-1 bg-table text-ink">
      <p role="status" className="sr-only">
        {spoken}
      </p>
      <div className="page-x grid gap-x-16 gap-y-10 py-[clamp(1.75rem,4vw,3.25rem)] lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div>
            {answer ? (
              <>
                <h2 className="mb-3 font-display text-[clamp(2.5rem,5vw,4.75rem)] leading-[1.03] font-normal tracking-[-0.02em]">
                  {title}
                </h2>
                <p className="max-w-[36ch] text-[1.35rem] leading-snug">{explain(answer, model)}</p>
                {answer.mgPerKg !== undefined && <p className="mt-3 max-w-[52ch]">{food?.why}</p>}
                {answer.verdict === "watch" && answer.reason === "dose" && (
                  <p className="mt-3 max-w-[52ch]">
                    Chocolate is also fatty, and a lot of fat can inflame his pancreas.
                  </p>
                )}
              </>
            ) : (
              <p className="max-w-[36ch] text-[1.35rem] leading-snug">{missing(model)}</p>
            )}
          </div>
          {!answer && food?.rule.kind === "choice" && (
            <dl className="mt-6 grid max-w-[60ch] gap-4">
              {food.rule.options.slice(0, -1).map((option) => (
                <div key={option.id}>
                  <dt className="font-bold">
                    {TITLES[option.verdict]}: {option.label}
                  </dt>
                  <dd>{option.why}</dd>
                </div>
              ))}
            </dl>
          )}
          {answer?.verdict === "watch" && (
            <h3 className="mt-10 font-display text-2xl font-normal">If you are still worried</h3>
          )}
          {answer && <Calls country={state.country} onCountry={(country) => set({ country })} />}
          {answer && answer.verdict !== "now" && (
            <p className="mt-6 max-w-[52ch]">
              Call anyway if he is a puppy, old, pregnant or ill, if he takes medicine, or if he ate more than one
              thing.
            </p>
          )}
        </div>

        {answer && (
          <div className="grid content-start gap-7">
            {answer.mgPerKg !== undefined && <DoseScale mgPerKg={answer.mgPerKg} />}
            {answer.verdict !== "watch" && <Tell key={food?.id ?? state.other} model={model} />}
            {food && !(answer.reason === "unwell") && (
              <section>
                <Heading>What to look for</Heading>
                <p>{food.signs}</p>
                {food.onset && <p className="mt-1">{food.onset}</p>}
                <p className="mt-1">If you see any of this, call right away.</p>
              </section>
            )}
            {food && (
              <section>
                <Heading>Where this comes from</Heading>
                <ul className="grid gap-3">
                  {food.sources.map((source) => (
                    <li key={source.url + source.quote}>
                      <q>{source.quote}</q>{" "}
                      <a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                        {source.title}
                      </a>
                      , checked {source.checked}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <p className="border-t-2 border-ink/25 pt-4">{NOTE}</p>
          </div>
        )}

        {!answer && food && <p className="max-w-[60ch] self-start">{NOTE}</p>}

        {food?.rule.kind === "dose" && (
          <div className="lg:col-span-2">
            <DoseTable label={food.label} mgPerGram={food.rule.mgPerGram} />
          </div>
        )}
      </div>
    </section>
  );
}
