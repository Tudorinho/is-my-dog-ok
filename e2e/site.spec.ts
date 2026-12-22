import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const amount = (page: Page) => page.getByLabel("Amount in", { exact: false });
const weight = (page: Page) => page.getByLabel("His weight in", { exact: false });
const verdict = (page: Page) => page.getByRole("heading", { level: 2 });
const picker = (page: Page) => page.getByRole("button", { name: "What he ate" });

async function pick(page: Page, field: string, option: string) {
  await page.getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function open(page: Page, path = "") {
  await page.goto(path);
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
}

async function eat(page: Page, words: string) {
  await picker(page).click();
  await page.getByRole("combobox", { name: "What did he eat?" }).fill(words);
  await page.keyboard.press("Enter");
}

test("works out a dose, and follows every change", async ({ page }) => {
  await open(page);
  await eat(page, "dark choc");
  await expect(page).toHaveURL(/\/is-my-dog-ok\/dark-chocolate\/$/);
  await expect(verdict(page)).toHaveCount(0);

  await amount(page).fill("40");
  await expect(page.getByText("Add what he weighs.").first()).toBeVisible();
  await weight(page).fill("12");
  await expect(verdict(page)).toHaveText("Call your vet today");
  await expect(page.getByText("That is 18.6 mg")).toBeVisible();

  // The same number in pounds is a much lighter dog.
  await pick(page, "Unit for his weight", "lb");
  await expect(verdict(page)).toHaveText("Call now");
  await expect(page.locator("html")).toHaveAttribute("data-verdict", "now");

  await pick(page, "Unit for his weight", "kg");
  await amount(page).fill("2,5");
  await expect(verdict(page)).toHaveText("Watch him");

  await amount(page).fill("40g");
  await expect(page.getByText("Type each number on its own").last()).toBeVisible();
  for (const nonsense of ["", "0", "abc", "-5"]) {
    await amount(page).fill(nonsense);
    await expect(verdict(page)).toHaveCount(0);
  }

  await pick(page, "Not sure how much?", "I don’t know");
  await expect(verdict(page)).toHaveText("Call now");
});

test("forgets the amount when the food changes", async ({ page }) => {
  await open(page, "milk-chocolate/");
  await amount(page).fill("500");
  await weight(page).fill("5");
  await expect(verdict(page)).toHaveText("Call now");
  await eat(page, "carrot");
  await expect(verdict(page)).toHaveText("Watch him");
  await eat(page, "milk chocolate");
  await expect(amount(page)).toHaveValue("");
  await expect(weight(page)).toHaveValue("5");
  await expect(verdict(page)).toHaveCount(0);
});

test("finds everyday words, and never leaves an unknown food without advice", async ({ page }) => {
  await open(page);
  await eat(page, "advil");
  await expect(picker(page)).toContainText("ibuprofen");
  await expect(verdict(page)).toHaveText("Call now");

  await eat(page, "granite");
  await expect(picker(page)).toContainText("granite");
  await expect(verdict(page)).toHaveText("Call your vet and ask");
  await expect(page.getByText("We don’t know “granite”").first()).toBeVisible();
});

test("asks one more thing when it matters", async ({ page }) => {
  await open(page, "homework/");
  await expect(verdict(page)).toHaveCount(0);
  await pick(page, "Tell us more", "Just a page");
  await expect(verdict(page)).toHaveText("Watch him");
  await pick(page, "Tell us more", "But I don’t know how much");
  await expect(verdict(page)).toHaveText("Call now");
});

test("puts signs before everything else", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "He is already unwell" }).click();
  await expect(verdict(page)).toHaveText("Call now");
  await expect(page.getByRole("link", { name: /ASPCA Poison Control/ })).toHaveAttribute("href", "tel:+18884264435");
});

test("draws the breed, puts it in the summary and changes nothing else", async ({ page }) => {
  await open(page, "grapes/");
  await pick(page, "His breed", "Mixed breed");
  await expect(page.locator('svg[data-breed="mixed"]')).toBeVisible();
  await pick(page, "When he ate it", "Just now");
  await page.getByLabel("How much he ate, for the call").fill("about 10");
  await page.getByLabel("His weight in kilograms, for the call").fill("9");
  await expect(page.getByTestId("tell")).toHaveText(
    "“My mixed-breed dog ate grapes (about 10) just now. He weighs 9 kg.”",
  );
  await expect(verdict(page)).toHaveText("Call now");

  // The unit chosen here is the one the next answer uses.
  await pick(page, "Unit for his weight", "lb");
  await expect(page.getByTestId("tell")).toContainText("He weighs 9 lb.");
  await eat(page, "ibuprofen");
  await expect(page.getByTestId("tell")).toHaveText("“My mixed-breed dog ate ibuprofen. He weighs 9 lb.”");
});

test("remembers the dog, and still works when storage is blocked", async ({ page, browser }) => {
  await open(page, "dark-chocolate/");
  await pick(page, "His breed", "Husky");
  await weight(page).fill("22");
  await open(page, "milk-chocolate/");
  await expect(weight(page)).toHaveValue("22");
  await expect(page.locator('svg[data-breed="husky"]')).toBeVisible();

  const context = await browser.newContext();
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  const blocked = await context.newPage();
  await open(blocked, "grapes/");
  await expect(verdict(blocked)).toHaveText("Call now");
  await context.close();
});

test("works with the keyboard alone", async ({ page }) => {
  await open(page);
  await picker(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("choc");
  await page.keyboard.press("ArrowDown");
  const active = page.getByRole("dialog").getByRole("option", { selected: true });
  const name = await active.innerText();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(picker(page)).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.type("choc");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(picker(page)).toContainText(name.split("\n")[0]!.trim());
});

test("opens its own lists, which work like native ones", async ({ page }) => {
  await open(page, "avocado/");
  const choice = page.getByRole("combobox", { name: "Tell us more" });
  const list = page.getByRole("listbox", { name: "Tell us more" });
  await choice.focus();
  await page.keyboard.press("ArrowDown");
  await expect(list).toBeVisible();
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(choice).toBeFocused();
  await expect(verdict(page)).toHaveCount(0);

  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(choice).toHaveText(/and the stone too/);
  await expect(verdict(page)).toHaveText("Call now");

  // Typing the first letters finds a breed, and a click elsewhere closes the list.
  await page.getByRole("combobox", { name: "His breed" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("hus");
  await page.keyboard.press("Enter");
  await expect(page.locator('main > div svg[data-breed="husky"]')).toBeVisible();
  await choice.click();
  await expect(list).toBeVisible();
  await verdict(page).click();
  await expect(list).toBeHidden();
  await expect(page.locator("select")).toHaveCount(0);
});

test("keeps an open list on a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, "dark-chocolate/");
  for (const field of ["His breed", "Unit for the amount", "Not sure how much?", "Not sure of his weight?"]) {
    await page.getByRole("combobox", { name: field, exact: true }).click();
    const box = await page.locator(".dropdown").boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 360, field).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
  }
});

test("answers without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("grapes/");
  await expect(verdict(page)).toHaveText("Call now");
  await expect(page.locator("html")).toHaveAttribute("data-verdict", "now");
  await page.goto("dark-chocolate/");
  await expect(page.getByRole("row", { name: "10 kg (22 lb) 17 g 35 g" })).toBeVisible();
  await page.goto("homework/");
  await expect(page.getByText("A lot of paper can block his gut, and so can a cover or staples.")).toBeVisible();
  await context.close();
});

test("shows its own page for a wrong address", async ({ page }) => {
  const response = await page.goto("no-such-page/");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "start here" }).click();
  await expect(page).toHaveURL(/\/is-my-dog-ok\/$/);
});

test("asks no other site for anything, and fits the screen", async ({ page }) => {
  const outside: string[] = [];
  page.on("request", (request) => {
    if (!/^(http:\/\/localhost:4190\/is-my-dog-ok\/|data:)/.test(request.url())) outside.push(request.url());
  });
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["", "extra-dark-chocolate/", "sachet/", "foods/", "sources/", "about/"]) {
    await page.goto(path);
    if (path.startsWith("extra")) {
      await pick(page, "His breed", "Golden Retriever");
      await amount(page).fill("123.45");
      await weight(page).fill("123.45");
    }
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra, path || "home").toBeLessThanOrEqual(0);
  }
  expect(outside).toEqual([]);
});

for (const path of ["", "grapes/", "dark-chocolate/", "homework/", "foods/", "sources/", "about/"]) {
  test(`is accessible: ${path || "home"}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    if (path === "dark-chocolate/") {
      await amount(page).fill("40");
      await weight(page).fill("12");
      await expect(verdict(page)).toBeVisible();
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    if (path === "") {
      await page.getByRole("combobox", { name: "His breed" }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.keyboard.press("Escape");
      await picker(page).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
  });
}
