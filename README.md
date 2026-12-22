# Is My Dog OK?

A website for the moment your dog has eaten something he shouldn't. Complete one sentence, and see how urgent it is, why, and who to call.

**[Open the site](https://tudorinho.github.io/is-my-dog-ok/)**

![The sentence “Is my Husky OK? He ate dark chocolate, about 80 g. He weighs 28 kg.” with a worried husky and the answer “Call your vet today”](docs/screenshot.png)

> The information comes from published sources but has not been verified by a vet. It does not replace one.

## How it decides

There are three answers: **call now**, **call your vet today** and **watch him**. None of them says that something is safe, because the sources do not either.

Each of the 80 entries follows one of three rules:

| Rule                                                | Example                                                               |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| **Fixed:** the same answer for any amount           | Grapes. No amount is known to be fine, so the site asks nothing else. |
| **Choice:** one question first                      | Peanut butter. It depends on whether it has xylitol.                  |
| **Dose:** worked out from the amount and his weight | Chocolate, in mg of stimulants for each kilo of dog.                  |

For chocolate, the Merck Veterinary Manual reports mild signs from 20 mg/kg. The site says to call now from 20, and to call your vet from 10.

When something is unclear, it assumes the worse case. An unknown amount of chocolate is an emergency, a size range counts as its lightest dog, and a food that is not in the list is never treated as harmless.

## Being wrong is the main risk

- **No entry without a source.** The schema requires a link, a date and the exact quote. The build fails without them.
- **Quotes are checked against the live pages.** `npm run quotes` opens each source and looks for the words. A few sites refuse automated visits, and the script lists those to check by hand.
- **Rules are tested over every entry.** More food never gives a milder answer, a lighter dog never does either, a dog who is already unwell is always an emergency, and no text gives treatment advice.
- **One function makes every decision.** `src/engine` has no access to React, the page or storage, and ESLint enforces that.

## How it is built

**Astro**, **React**, **TypeScript**, **GSAP** and **Tailwind CSS**, as static files on GitHub Pages.

Astro renders a page for every entry at build time, so most answers can be read before any JavaScript runs. React takes over the sentence. Nothing you type leaves your device.

All the breeds share one drawn face. A breed is a small set of shapes and colours, and GSAP moves the same ears, eyes and eyebrows on each of them. He stops playing when the answer is serious.

| Path                | What it holds                  |
| ------------------- | ------------------------------ |
| `src/content/foods` | One file for each entry        |
| `src/engine`        | Units, search and the decision |
| `src/app`           | The sentence and the answer    |
| `src/dog`           | Breeds, drawing and motion     |

## Run it

You need Node 24 or 26.

```bash
npm install
npm run dev
```

| Command                             | What it does                                                 |
| ----------------------------------- | ------------------------------------------------------------ |
| `npm test`                          | tests the rules and every entry                              |
| `npm run build && npm run e2e`      | tests the built site in a browser, with accessibility checks |
| `npm run lint`, `npm run typecheck` | style and types                                              |
| `npm run quotes`                    | compares the quotes with their sources                       |
| `npm run review`                    | writes a table of every answer and its source                |

The typefaces are [Caprasimo](https://fonts.google.com/specimen/Caprasimo) and [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), both under the SIL Open Font License. GSAP is free to use under [its own licence](https://gsap.com/standard-license).
