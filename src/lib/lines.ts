export const COUNTRIES = [
  { id: "all", label: "All" },
  { id: "us", label: "US" },
  { id: "uk", label: "UK" },
  { id: "other", label: "Elsewhere" },
] as const;
export type Country = (typeof COUNTRIES)[number]["id"];

/** Numbers and fees as published on each line's own site on 2026-12-22. */
export const LINES = [
  {
    country: "us",
    name: "ASPCA Poison Control",
    number: "(888) 426-4435",
    tel: "+18884264435",
    fee: "US, 24/7, a fee may apply",
  },
  {
    country: "us",
    name: "Pet Poison Helpline",
    number: "(855) 764-7661",
    tel: "+18557647661",
    fee: "US, 24/7, $99 per incident",
  },
  {
    country: "uk",
    name: "Animal PoisonLine",
    number: "01202 509 000",
    tel: "+441202509000",
    fee: "UK, 24 hours, £35 to £45",
  },
] as const;

export const VET_SEARCH = "https://www.google.com/maps/search/?api=1&query=emergency+vet+near+me";
