export const pageTitle = (food: { label: string } | null): string =>
  food ? `My dog ate ${food.label}. Is he OK?` : "Is my dog OK? What to do when he ate something";
