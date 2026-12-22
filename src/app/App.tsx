import { useEffect, useRef } from "react";
import type { FoodEntry } from "../content/schema";
import { Dog, type Holding } from "../dog/Dog";
import { pageTitle } from "../lib/titles";
import { Result } from "./Result";
import { Sentence } from "./Sentence";
import { useCase } from "./useCase";

interface Props {
  foods: FoodEntry[];
  initialFood: FoodEntry | null;
  /** The address of the home page, which every food page sits under. */
  home: string;
}

export function App({ foods, initialFood, home }: Props) {
  const model = useCase(initialFood);
  const { state, answer } = model;
  const verdict = answer?.verdict;
  const page = useRef(initialFood?.id ?? "");

  // The whole page changes colour with the verdict, not only this component.
  useEffect(() => {
    if (verdict) document.documentElement.dataset["verdict"] = verdict;
    else delete document.documentElement.dataset["verdict"];
  }, [verdict]);

  // Keeps the address in step with the sentence, so that it can be shared.
  useEffect(() => {
    const next = state.food?.id ?? "";
    if (next === page.current) return;
    page.current = next;
    history.replaceState(null, "", next ? `${home}${next}/` : home);
    document.title = pageTitle(state.food);
  }, [state.food, home]);

  const holding: Holding =
    state.food?.id === "homework"
      ? "paper"
      : (!state.food && !state.other) || state.food?.rule.kind === "dose"
        ? "crumbs"
        : null;

  return (
    <main className="flex flex-1 flex-col" data-ready={state.ready}>
      <h1 className="sr-only">{pageTitle(state.food)}</h1>
      <div className="page-x grid flex-1 items-end gap-x-5 pt-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="self-center pb-8">
          <Sentence foods={foods} model={model} />
        </div>
        <div className="mx-auto w-full max-w-[19rem] self-end overflow-hidden pt-2 md:mr-0 md:max-w-2xl md:pt-6">
          <Dog breed={state.breed} mood={verdict ?? "idle"} holding={holding} />
        </div>
      </div>
      <Result model={model} />
    </main>
  );
}
