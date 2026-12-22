import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Verdict } from "../engine/types";
import type { BreedId } from "./breeds";

export type Mood = Verdict | "idle";

interface Pose {
  y: number;
  ears: number;
  brows: number;
  lids: number;
  gaze: [x: number, y: number];
  tongue: boolean;
}

/** Guilty dogs look away. For "now" he lies low and nothing playful moves. */
const POSES: Record<Mood, Pose> = {
  idle: { y: 0, ears: 0, brows: 0, lids: 0, gaze: [0, 0], tongue: false },
  watch: { y: -10, ears: 12, brows: 0, lids: 0, gaze: [0, 0], tongue: true },
  today: { y: 24, ears: -7, brows: 24, lids: 0.2, gaze: [-9, -7], tongue: false },
  now: { y: 46, ears: -4, brows: 28, lids: 0.36, gaze: [0, 2], tongue: false },
};

const UNDER_THE_TABLE = 480;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function strike(svg: SVGSVGElement, pose: Pose, duration: number) {
  const find = gsap.utils.selector(svg);
  const to = { duration, ease: "back.out(1.6)", overwrite: "auto" } as const;
  gsap.to(find(".face"), { ...to, y: pose.y });
  gsap.to(find(".ear"), { ...to, rotation: pose.ears, svgOrigin: "200 160" });
  gsap.to(find(".brow-left"), { ...to, rotation: -pose.brows, transformOrigin: "50% 50%" });
  gsap.to(find(".brow-right"), { ...to, rotation: pose.brows, transformOrigin: "50% 50%" });
  gsap.to(find(".lids"), { duration, scaleY: pose.lids, opacity: pose.lids ? 1 : 0, svgOrigin: "350 188" });
  gsap.to(find(".gaze"), { duration, x: pose.gaze[0], y: pose.gaze[1], overwrite: "auto" });
  gsap.to(find(".tongue"), { duration, opacity: pose.tongue ? 1 : 0, y: pose.tongue ? 0 : -20, overwrite: "auto" });
}

/** Moves the dog, and returns the breed to draw: the old one until he is out of sight. */
export function useDogMotion(ref: RefObject<SVGSVGElement | null>, breed: BreedId, mood: Mood): BreedId {
  const [shown, setShown] = useState(breed);
  const previous = useRef(shown);

  useEffect(() => {
    if (breed === shown || !ref.current) return;
    const duck = gsap.to(ref.current.querySelector(".peek"), {
      y: UNDER_THE_TABLE,
      duration: reducedMotion() ? 0 : 0.3,
      ease: "power2.in",
      onComplete: () => setShown(breed),
    });
    return () => {
      duck.kill();
    };
  }, [ref, breed, shown]);

  // Runs before paint, so that a new breed never flashes in the wrong pose.
  useBrowserLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const isNew = previous.current !== shown;
    previous.current = shown;
    strike(svg, POSES[mood], isNew || reducedMotion() ? 0 : 0.5);
    if (!isNew || reducedMotion()) return;
    const pop = gsap.fromTo(
      svg.querySelector(".peek"),
      { y: UNDER_THE_TABLE },
      { y: 0, duration: 0.55, ease: "back.out(1.5)" },
    );
    return () => {
      pop.progress(1);
    };
  }, [ref, shown, mood]);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || mood === "now" || reducedMotion()) return;
    const find = gsap.utils.selector(svg);
    const context = gsap.context(() => {
      const blink = gsap.timeline({ repeat: -1, repeatDelay: 3.6, delay: 2 });
      blink
        .to(find(".eyes"), { scaleY: 0.06, svgOrigin: "350 226", duration: 0.08 })
        .to(find(".eyes"), { scaleY: 1, duration: 0.12 });
      if (mood === "idle") {
        gsap
          .timeline({ repeat: -1, repeatDelay: 3, delay: 1.4 })
          .to(find(".tongue"), { opacity: 1, y: 0, duration: 0.2 })
          .to(find(".tongue"), { x: 14, duration: 0.18, yoyo: true, repeat: 3 })
          .to(find(".tongue"), { opacity: 0, y: -20, x: 0, duration: 0.2 });
      }
    });
    if (mood === "today") return () => context.revert();

    const gaze = find(".gaze");
    const x = gsap.quickTo(gaze, "x", { duration: 0.3 });
    const y = gsap.quickTo(gaze, "y", { duration: 0.3 });
    const follow = (event: PointerEvent) => {
      const box = svg.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      x((dx / distance) * 9);
      y((dy / distance) * 9);
    };
    addEventListener("pointermove", follow);
    return () => {
      removeEventListener("pointermove", follow);
      context.revert();
    };
  }, [ref, shown, mood]);

  return shown;
}
