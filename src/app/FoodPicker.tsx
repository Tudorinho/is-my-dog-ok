import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { FoodEntry } from "../content/schema";
import { searchFoods } from "../engine/search";
import { Chevron } from "./Dropdown";
import { GROUPS } from "../lib/groups";

interface Props {
  foods: FoodEntry[];
  label: string;
  /** What follows in the sentence. Kept inside, so that it never starts a line on its own. */
  end: string;
  onPick: (food: FoodEntry) => void;
  onOther: (typed: string) => void;
}

/** The blank for what he ate: a button in the sentence that opens a searchable list. */
export function FoodPicker({ foods, label, end, onPick, onOther }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const found = useMemo(() => searchFoods(foods, query), [foods, query]);
  const typed = query.trim();
  // The last option is always there, so that nobody is left without an answer.
  const count = found.length + 1;

  const open = () => {
    setQuery("");
    setActive(0);
    dialog.current?.showModal();
  };
  const choose = (index: number) => {
    const food = found[index];
    dialog.current?.close();
    if (food) onPick(food);
    else onOther(typed || "something else");
  };
  const move = (to: number) => {
    const next = (to + count) % count;
    setActive(next);
    list.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") move(active + 1);
    else if (event.key === "ArrowUp") move(active - 1);
    else if (event.key === "Enter") choose(active);
    else return;
    event.preventDefault();
  };

  const option = (index: number, text: string, hint?: string) => (
    <div
      key={index}
      id={`${id}-${index}`}
      role="option"
      aria-selected={index === active}
      data-index={index}
      onClick={() => choose(index)}
      onPointerMove={() => setActive(index)}
      className="cursor-pointer rounded-lg px-4 py-2.5 aria-selected:bg-ink aria-selected:text-cream"
    >
      {text}
      {hint && <span className="ml-2 text-base opacity-75">{hint}</span>}
    </div>
  );

  /** Shows why a food matched, when its own name does not say it. */
  const matched = (food: FoodEntry) => {
    if (!typed || searchFoods([{ ...food, aliases: [] }], typed).length) return undefined;
    return food.aliases.find((alias) => searchFoods([{ ...food, label: alias, aliases: [] }], typed).length);
  };

  return (
    <>
      <button type="button" className="group slot text-left" aria-haspopup="dialog" onClick={open}>
        <span className="sr-only">What he ate: </span>
        {label}
        <span aria-hidden="true" className="text-cream">
          {end}
        </span>
        <Chevron />
      </button>
      <dialog
        ref={dialog}
        aria-label="What did he eat?"
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto h-dvh max-h-dvh w-full max-w-xl bg-cream font-sans text-lg leading-normal font-medium tracking-normal text-ink backdrop:bg-ink/70 sm:h-[min(40rem,86dvh)] sm:rounded-2xl"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 p-4">
            <input
              autoFocus
              type="text"
              role="combobox"
              aria-label="What did he eat?"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={`${id}-${active}`}
              aria-autocomplete="list"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Type what he ate"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="min-w-0 flex-1 rounded-lg border-2 border-ink bg-white px-4 py-3 placeholder:text-ink/70"
            />
            <button
              type="button"
              className="px-2 py-3 underline underline-offset-4"
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
          </div>
          <div
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label="What he ate"
            tabIndex={-1}
            className="flex-1 overflow-y-auto px-4 pb-4"
          >
            {typed
              ? found.map((food, index) => option(index, food.label, matched(food)))
              : (Object.keys(GROUPS) as FoodEntry["group"][]).map((group) => (
                  <div key={group} role="group" aria-label={GROUPS[group]}>
                    <div aria-hidden="true" className="px-4 pt-4 pb-1 font-display text-xl">
                      {GROUPS[group]}
                    </div>
                    {found.map((food, index) => (food.group === group ? option(index, food.label) : null))}
                  </div>
                ))}
            <div role="presentation" className="mt-3 border-t-2 border-ink/15 pt-3">
              {option(found.length, typed ? `None of these: “${typed}”` : "Something else")}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
