import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface Option {
  id: string;
  label: string;
  icon?: ReactNode;
}

interface Props {
  /** The accessible name of the field. */
  label: string;
  /** What the closed field shows. */
  children: ReactNode;
  value: string;
  options: readonly Option[];
  /** A line above the options, when they need explaining. */
  hint?: string;
  onPick: (id: string) => void;
  className: string;
  chevron?: boolean;
}

/** Marks a field that opens a list. */
export function Chevron() {
  return (
    <svg
      viewBox="0 0 12 8"
      aria-hidden="true"
      className="ml-[0.17em] inline-block h-auto w-[0.42em] min-w-2.5 align-middle transition-transform group-aria-expanded:rotate-180"
    >
      <path
        d="M1.5 1.5 6 6l4.5-4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const GAP = 8;
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A list to choose from, drawn by the site instead of the system. Focus stays on the field, and the keyboard
 * works as it does in a native one: arrows, Home, End, Enter, Space, Escape and typing the first letters.
 */
export function Dropdown({ label, children, value, options, hint, onPick, className, chevron = true }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLSpanElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();

  const show = () => {
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.id === value),
      ),
    );
    setOpen(true);
  };
  const choose = (index: number) => {
    const option = options[index];
    setOpen(false);
    if (option) onPick(option.id);
  };

  // Keeps the list on the screen: moved sideways when it is too far right, and above when there is no room below.
  useBrowserLayoutEffect(() => {
    const list = panel.current;
    const field = root.current?.getBoundingClientRect();
    if (!open || !list || !field) return;
    const edge = document.documentElement.clientWidth - 12;
    const below = innerHeight - field.bottom - GAP * 2;
    const above = field.top - GAP * 2;
    const upwards = list.offsetHeight > below && above > below;
    list.style.left = `${Math.min(0, Math.max(12 - field.left, edge - field.left - list.offsetWidth))}px`;
    list.style.maxHeight = `${Math.max(160, Math.min(540, upwards ? above : below))}px`;
    list.style[upwards ? "bottom" : "top"] = `calc(100% + ${GAP}px)`;
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const jump = (letter: string): number => {
    const now = Date.now();
    typed.current = { text: now - typed.current.at < 700 ? typed.current.text + letter : letter, at: now };
    return options.findIndex((option) => option.label.toLowerCase().startsWith(typed.current.text.toLowerCase()));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (key === "Tab") {
      setOpen(false);
      return;
    }
    const last = options.length - 1;
    if (!open) {
      if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) return;
      show();
    } else if (key === "Escape") setOpen(false);
    else if (key === "Enter" || (key === " " && Date.now() - typed.current.at > 700)) choose(active);
    else if (key === "ArrowDown") setActive(Math.min(last, active + 1));
    else if (key === "ArrowUp") setActive(Math.max(0, active - 1));
    else if (key === "Home") setActive(0);
    else if (key === "End") setActive(last);
    else if (key.length === 1) {
      const found = jump(key);
      if (found >= 0) setActive(found);
    } else return;
    event.preventDefault();
  };

  return (
    <span ref={root} className="relative inline-block">
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`group text-left ${className}`}
      >
        {children}
        {chevron && <Chevron />}
      </button>
      {open && (
        <span
          ref={panel}
          // Keeps the focus on the field while the list is used with a pointer.
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          className="dropdown absolute z-20 flex w-max max-w-[min(26rem,calc(100vw-1.5rem))] min-w-[max(100%,6rem)] flex-col rounded-2xl bg-cream p-1.5 font-sans text-lg leading-snug font-medium tracking-normal whitespace-normal text-ink"
        >
          {hint && <span className="px-3.5 pt-2 pb-1.5 text-base">{hint}</span>}
          <span
            role="listbox"
            id={`${id}-list`}
            aria-label={label}
            className="block min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            {options.map((option, index) => (
              <span
                key={option.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={option.id === value}
                data-active={index === active}
                onClick={() => choose(index)}
                onPointerMove={() => setActive(index)}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[0.65rem] px-3.5 py-1.5 data-[active=true]:bg-ink data-[active=true]:text-cream"
              >
                {option.icon}
                <span className="flex-1">{option.label}</span>
                {option.id === value && (
                  <svg viewBox="0 0 16 12" aria-hidden="true" className="ml-2 w-4 shrink-0">
                    <path
                      d="m1.5 6.5 4 4 9-9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
