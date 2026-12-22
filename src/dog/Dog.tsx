import { useId, useRef, type ReactNode } from "react";
import { BREEDS, type BreedId, type Look } from "./breeds";
import { useDogMotion, type Mood } from "./motion";

const INK = "#2b140d";
const Mirrored = ({ children }: { children: ReactNode }) => <g transform="translate(700 0) scale(-1 1)">{children}</g>;

function Ear({
  shape,
  fill,
  inner,
}: {
  shape: Exclude<Look["ears"], "mixed">;
  fill: string;
  inner?: string | undefined;
}) {
  switch (shape) {
    case "fold":
      return (
        <path
          className="ear"
          fill={fill}
          d="M222 112C168 84 100 112 74 186C54 246 62 318 102 330C146 338 184 276 212 206Z"
        />
      );
    case "long":
      return (
        <path
          className="ear"
          fill={fill}
          d="M216 128C120 96 44 190 52 328C58 424 130 440 166 372C194 316 186 214 216 128Z"
        />
      );
    case "prick":
      return (
        <g className="ear">
          <path fill={fill} d="M172 250L138 34C136 12 156 6 172 18L314 104Z" />
          <path fill={inner} d="M186 190L160 60L262 118Z" />
        </g>
      );
    case "bat":
      return (
        <g className="ear">
          <path fill={fill} d="M176 232C132 150 120 50 154 26C192 4 262 58 288 112Z" />
          <path fill={inner} d="M188 178C160 120 150 72 166 58C188 48 230 82 250 116Z" />
        </g>
      );
    case "curl":
      return (
        <g className="ear" fill={fill}>
          <circle cx="164" cy="190" r="54" />
          <circle cx="126" cy="250" r="60" />
          <circle cx="112" cy="326" r="58" />
          <circle cx="150" cy="376" r="46" />
          <circle cx="176" cy="300" r="48" />
        </g>
      );
  }
}

function Ears({ look }: { look: Look }) {
  if (look.ears === "mixed") {
    return (
      <>
        <Ear shape="fold" fill={look.dark} />
        <Mirrored>
          <Ear shape="prick" fill={look.fur} inner={look.innerEar} />
        </Mirrored>
      </>
    );
  }
  const ear = <Ear shape={look.ears} fill={look.dark} inner={look.innerEar} />;
  return (
    <>
      {ear}
      <Mirrored>{ear}</Mirrored>
    </>
  );
}

function Eye({ x, iris }: { x: number; iris?: string | undefined }) {
  return (
    <>
      <circle cx={x} cy="228" r="21" fill={iris ?? INK} />
      {iris && <circle cx={x} cy="228" r="11" fill={INK} />}
      <circle cx={x + 7} cy="220" r="6" fill="#fff" />
    </>
  );
}

function Face({ look, mood, holding }: { look: Look; mood: Mood; holding: Holding }) {
  const earsBehind = look.ears !== "fold" && look.ears !== "long" && look.ears !== "curl";
  const brow = look.brow ?? look.dark;
  const lid = look.lid ?? look.fur;
  const sockets = useId();
  const worried = mood === "today" || mood === "now";
  return (
    <g className="face">
      {earsBehind && <Ears look={look} />}
      <path d={look.head} fill={look.fur} />
      {look.marks?.map((mark) => (
        <path
          key={mark.d}
          d={mark.d}
          fill={mark.fill ?? "none"}
          stroke={mark.stroke}
          strokeWidth="8"
          strokeLinecap="round"
        />
      ))}
      {!earsBehind && <Ears look={look} />}
      <path d={look.muzzle} fill={look.snout} />
      {look.tuft && <path d={look.tuft} fill={look.fur} />}
      {look.curls?.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={look.dark} />
      ))}
      <g className="eyes">
        <ellipse cx="258" cy="226" rx="31" ry="33" fill="#fff" />
        <ellipse cx="442" cy="226" rx="31" ry="33" fill="#fff" />
        <g className="gaze">
          <Eye x={258} iris={look.iris} />
          <Eye x={442} iris={look.iris} />
        </g>
      </g>
      <clipPath id={sockets}>
        <ellipse cx="258" cy="226" rx="32" ry="34" />
        <ellipse cx="442" cy="226" rx="32" ry="34" />
      </clipPath>
      <g clipPath={`url(#${sockets})`}>
        <g className="lids" style={{ opacity: 0 }}>
          <path d="M222 190H294V262H222Z" fill={lid} />
          <path d="M406 190H478V262H406Z" fill={look.patch?.lid ?? lid} />
        </g>
      </g>
      <rect className="brow-left" x="226" y="160" width="62" height="16" rx="8" fill={brow} />
      <rect className="brow-right" x="412" y="160" width="62" height="16" rx="8" fill={look.patch?.brow ?? brow} />
      <path className="tongue" style={{ opacity: 0 }} d="M322 390C318 448 382 448 378 390Z" fill="#e8737f" />
      <path d="M296 300C296 276 404 276 404 300C404 334 372 352 350 352S296 334 296 300Z" fill={INK} />
      <ellipse cx="330" cy="297" rx="14" ry="6" fill="#fff" opacity=".33" />
      <path
        fill="none"
        stroke={INK}
        strokeWidth="8"
        strokeLinecap="round"
        d={
          worried
            ? "M350 350V372M288 394C306 368 394 368 412 394"
            : "M350 350V376M350 376C334 406 280 404 262 376M350 376C366 406 420 404 438 376"
        }
      />
      {holding === "crumbs" && (
        <path
          fill="#4a2012"
          d="M286 416l16-7 7 14-14 7zM402 410l13 5-5 12-12-3zM328 426l10-4 4 9-9 3zM372 434l8 2-3 8-8-2z"
        />
      )}
      {holding === "paper" && (
        <>
          <path
            fill="#fff"
            d="M276 388L428 378L440 440L420 432L410 452L390 436L374 456L352 438L334 458L318 440L296 452L284 436Z"
          />
          <path stroke="#7fa6de" strokeWidth="4" d="M292 404L420 396M294 420L414 412" />
        </>
      )}
    </g>
  );
}

export type Holding = "crumbs" | "paper" | null;

/** A small portrait, for the list of breeds. */
export function DogHead({ breed }: { breed: BreedId }) {
  return (
    <svg viewBox="40 0 620 460" className="w-11 shrink-0" aria-hidden="true">
      <Face look={BREEDS[breed].look} mood="idle" holding={null} />
    </svg>
  );
}

export function Dog({ breed, mood, holding }: { breed: BreedId; mood: Mood; holding: Holding }) {
  const svg = useRef<SVGSVGElement>(null);
  const shown = useDogMotion(svg, breed, mood);
  const look: Look = BREEDS[shown].look;
  return (
    <svg ref={svg} viewBox="0 -6 700 466" className="block w-full" aria-hidden="true" data-breed={shown}>
      <g key={shown} className="peek">
        <Face look={look} mood={mood} holding={holding} />
      </g>
      <path fill={look.fur} d="M70 462C66 408 176 408 172 462ZM528 462C524 408 634 408 630 462Z" />
      <path
        stroke={look.dark}
        strokeWidth="6"
        strokeLinecap="round"
        d="M106 460V438M136 460V438M564 460V438M594 460V438"
      />
    </svg>
  );
}
