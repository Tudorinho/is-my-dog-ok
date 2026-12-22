import type { ReactNode } from "react";
import type { FoodEntry } from "../content/schema";
import { BREEDS, type BreedId } from "../dog/breeds";
import { AMOUNTS, SIZES } from "../engine/units";
import { FoodPicker } from "./FoodPicker";
import type { useCase } from "./useCase";

interface Option {
  id: string;
  label: string;
}

/** A blank that opens the device's own list, with the chosen words set in the sentence. */
function Pick(props: {
  label: string;
  shown: string;
  value: string;
  options: readonly Option[];
  placeholder?: string;
  onPick: (id: string) => void;
  className?: string;
}) {
  return (
    <span className={props.className ?? "slot"}>
      <span aria-hidden="true">{props.shown}</span>
      <select
        aria-label={props.label}
        value={props.value}
        onChange={(event) => props.onPick(event.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer text-base text-ink opacity-0"
      >
        {props.placeholder && (
          <option value="" disabled>
            {props.placeholder}
          </option>
        )}
        {props.options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}

/** A number that is as wide as its digits. */
function Number(props: { label: string; value: string; placeholder: string; onType: (text: string) => void }) {
  return (
    <span className="slot">
      <span className="relative inline-block">
        <span aria-hidden="true" className="invisible inline-block min-w-[1.1ch] pr-[0.06em] whitespace-pre">
          {props.value || props.placeholder}
        </span>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={6}
          aria-label={props.label}
          placeholder={props.placeholder}
          value={props.value}
          onChange={(event) => props.onType(event.target.value)}
          className="absolute inset-0 w-full bg-transparent p-0 leading-[inherit] outline-none placeholder:text-slot/80"
        />
      </span>
    </span>
  );
}

const Line = ({ children }: { children: ReactNode }) => <span className="block">{children}</span>;
const Keep = ({ children }: { children: ReactNode }) => <span className="whitespace-nowrap">{children}</span>;

const breeds = Object.entries<{ name: string; option?: string }>(BREEDS).map(([id, breed]) => ({
  id,
  label: breed.option ?? breed.name,
}));
const units = (...ids: string[]) => ids.map((id) => ({ id, label: id }));
const helper =
  "relative inline-block rounded underline underline-offset-4 focus-within:outline-3 focus-within:outline-offset-2";

export function Sentence({ foods, model }: { foods: FoodEntry[]; model: ReturnType<typeof useCase> }) {
  const { state, set, eat, eatOther } = model;
  const { food } = state;
  const rule = food?.rule;
  const chosen = rule?.kind === "choice" ? rule.options.find((option) => option.id === state.choice) : undefined;
  const dose = rule?.kind === "dose";

  return (
    <div role="group" aria-label="Your question">
      <div className="font-display text-[clamp(2.2rem,4.4vw,4.4rem)] leading-[1.18] font-normal tracking-[-0.02em]">
        <Line>
          Is my{" "}
          <Pick
            label="His breed"
            shown={BREEDS[state.breed].name}
            value={state.breed}
            options={breeds}
            onPick={(breed) => set({ breed: breed as BreedId })}
          />{" "}
          OK?
        </Line>
        <Line>
          He ate{" "}
          <FoodPicker
            foods={foods}
            label={state.other ?? food?.label ?? "something"}
            end={dose || rule?.kind === "choice" ? "," : "."}
            onPick={eat}
            onOther={eatOther}
          />
        </Line>
        {rule?.kind === "choice" && (
          <Line>
            <Pick
              label="Tell us more"
              shown={`${chosen?.label ?? "choose how"}.`}
              value={state.choice ?? ""}
              placeholder="Choose what fits"
              options={rule.options}
              onPick={(choice) => set({ choice })}
            />
          </Line>
        )}
        {dose && (
          <>
            <Line>
              about{" "}
              <Keep>
                <Number
                  label={state.amountUnit === "g" ? "Amount in grams" : "Amount in ounces"}
                  value={state.amount}
                  placeholder={state.amountUnknown ? "?" : "0"}
                  onType={(amount) => set({ amount, amountUnknown: false })}
                />{" "}
                <Pick
                  label="Unit for the amount"
                  shown={state.amountUnit}
                  value={state.amountUnit}
                  options={units("g", "oz")}
                  onPick={(unit) => set({ amountUnit: unit === "oz" ? "oz" : "g" })}
                />
                .
              </Keep>
            </Line>
            <Line>
              He weighs{" "}
              <Keep>
                <Number
                  label={state.weightUnit === "kg" ? "His weight in kilograms" : "His weight in pounds"}
                  value={state.weight}
                  placeholder="0"
                  onType={(weight) => set({ weight })}
                />{" "}
                <Pick
                  label="Unit for his weight"
                  shown={state.weightUnit}
                  value={state.weightUnit}
                  options={units("kg", "lb")}
                  onPick={(unit) => set({ weightUnit: unit === "lb" ? "lb" : "kg" })}
                />
                .
              </Keep>
            </Line>
          </>
        )}
      </div>

      {dose && (
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-base">
          <Pick
            className={helper}
            label="Not sure how much?"
            shown="Not sure how much?"
            value=""
            placeholder="Choose the closest, or the larger one"
            options={[...AMOUNTS, { id: "unknown", label: "I don’t know" }]}
            onPick={(id) => {
              const amount = AMOUNTS.find((known) => known.id === id);
              set(
                amount
                  ? { amount: String(amount.grams), amountUnit: "g", amountUnknown: false }
                  : { amount: "", amountUnknown: true },
              );
            }}
          />
          <Pick
            className={helper}
            label="Not sure of his weight?"
            shown="Not sure of his weight?"
            value=""
            placeholder="Choose his size. Under 2 kg, type his weight."
            options={SIZES}
            onPick={(id) => {
              const size = SIZES.find((known) => known.id === id);
              if (size) set({ weight: String(size.kg), weightUnit: "kg" });
            }}
          />
        </p>
      )}

      <button
        type="button"
        aria-pressed={state.unwell}
        onClick={() => set({ unwell: !state.unwell })}
        className="mt-6 rounded-xl rounded-bl-xs bg-cream px-5 py-3 font-bold text-wall aria-pressed:bg-ink aria-pressed:text-white"
      >
        He is already unwell{state.unwell && <span aria-hidden="true"> ✓</span>}
      </button>
    </div>
  );
}
