/** Every breed shares one face and its expressions. A breed only sets shapes, colours and markings. */
export interface Breed {
  /** In the sentence: "Is my … OK?" */
  name: string;
  /** In the list, when it differs. */
  option?: string;
  /** In the summary for the vet, when it differs. */
  spoken?: string;
  look: Look;
}

export interface Look {
  head: string;
  muzzle: string;
  fur: string;
  dark: string;
  snout: string;
  ears: "fold" | "long" | "prick" | "bat" | "curl" | "mixed";
  innerEar?: string;
  brow?: string;
  /** The right eyebrow and eyelid, when a patch covers that eye. */
  patch?: { brow: string; lid: string };
  lid?: string;
  iris?: string;
  marks?: { d: string; fill?: string; stroke?: string }[];
  tuft?: string;
  curls?: [x: number, y: number, r: number][];
}

const HEAD = "M150 540C128 260 190 78 350 78S572 260 550 540Z";
const WIDE = "M128 540C104 300 140 88 350 88S596 300 572 540Z";
const SLIM = "M176 540C160 270 214 78 350 78S540 270 524 540Z";
const ROUND = "M350 236C250 240 206 326 214 404C222 470 280 540 350 540S478 470 486 404C494 326 450 240 350 236Z";
const BLAZE =
  "M350 80C328 80 322 160 314 238C244 266 206 330 214 404C222 470 280 540 350 540S478 470 486 404C494 330 456 266 386 238C378 160 372 80 350 80Z";

const labrador: Look = {
  head: HEAD,
  muzzle: ROUND,
  fur: "#e6b872",
  dark: "#c58a43",
  snout: "#f5d9a8",
  ears: "fold",
};

export const BREEDS = {
  any: { name: "dog", option: "Any dog", look: labrador },
  labrador: { name: "Labrador", look: labrador },
  golden: {
    name: "Golden Retriever",
    look: {
      head: HEAD,
      muzzle: ROUND,
      fur: "#cf8436",
      dark: "#a85f1d",
      snout: "#ecb878",
      ears: "long",
      tuft: "M300 92C312 58 336 74 342 50C352 74 380 56 398 92C370 80 330 80 300 92Z",
    },
  },
  shepherd: {
    name: "German Shepherd",
    look: {
      head: HEAD,
      muzzle: ROUND,
      fur: "#c98a4a",
      dark: "#3a2a22",
      snout: "#69493a",
      ears: "prick",
      innerEar: "#d9a978",
      marks: [
        {
          d: "M350 78C280 78 232 112 204 166C260 140 316 150 350 236C384 150 440 140 496 166C468 112 420 78 350 78Z",
          fill: "#3a2a22",
        },
      ],
    },
  },
  frenchie: {
    name: "French Bulldog",
    look: {
      head: WIDE,
      muzzle: "M350 262C220 250 158 340 170 420C182 490 270 540 350 540S518 490 530 420C542 340 480 250 350 262Z",
      fur: "#8b919f",
      dark: "#666c7b",
      snout: "#b7bcc7",
      ears: "bat",
      innerEar: "#e3a9a5",
      marks: [{ d: "M312 150C326 164 326 184 316 202M388 150C374 164 374 184 384 202", stroke: "#666c7b" }],
    },
  },
  beagle: {
    name: "Beagle",
    look: { head: HEAD, muzzle: BLAZE, fur: "#cf8340", dark: "#9c5524", snout: "#ffeed0", ears: "long" },
  },
  dachshund: {
    name: "Dachshund",
    look: {
      head: SLIM,
      muzzle: "M350 250C272 254 238 330 244 404C250 470 294 540 350 540S450 470 456 404C462 330 428 254 350 250Z",
      fur: "#7d3d1c",
      dark: "#54260f",
      snout: "#cd8a4c",
      ears: "long",
      brow: "#cd8a4c",
    },
  },
  husky: {
    name: "Husky",
    look: {
      head: HEAD,
      muzzle:
        "M350 172C336 190 330 204 322 214C300 166 226 164 206 226C186 300 196 380 224 440C252 500 300 540 350 540S448 500 476 440C504 380 514 300 494 226C474 164 400 166 378 214C370 204 364 190 350 172Z",
      fur: "#75818f",
      dark: "#525d6b",
      snout: "#f7f8fa",
      ears: "prick",
      innerEar: "#f0d5cf",
      lid: "#f7f8fa",
      iris: "#74b8e6",
    },
  },
  poodle: {
    name: "Poodle",
    look: {
      head: SLIM,
      muzzle: "M350 256C278 260 244 332 250 404C256 470 296 540 350 540S444 470 450 404C456 332 422 260 350 256Z",
      fur: "#f3e3cb",
      dark: "#dcc3a0",
      snout: "#fbf3e6",
      ears: "curl",
      brow: "#c4a67e",
      curls: [
        [252, 118, 46],
        [448, 118, 46],
        [300, 82, 50],
        [400, 82, 50],
        [350, 68, 52],
        [350, 116, 48],
      ],
    },
  },
  mixed: {
    name: "mutt",
    option: "Mixed breed",
    spoken: "mixed-breed dog",
    look: {
      head: HEAD,
      muzzle: BLAZE,
      fur: "#b98757",
      dark: "#5f3b25",
      snout: "#fbeeda",
      ears: "mixed",
      innerEar: "#e0b08c",
      marks: [
        { d: "M390 130C450 120 520 180 510 270C480 300 410 290 392 240C382 200 380 160 390 130Z", fill: "#5f3b25" },
      ],
      patch: { brow: "#b98757", lid: "#5f3b25" },
      tuft: "M306 90L300 48L334 72L348 34L366 72L402 50L394 92Z",
    },
  },
  other: { name: "dog", option: "Another breed", look: labrador },
} satisfies Record<string, Breed>;

export type BreedId = keyof typeof BREEDS;
export const isBreed = (id: unknown): id is BreedId => typeof id === "string" && Object.hasOwn(BREEDS, id);
