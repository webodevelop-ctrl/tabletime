/** The restaurant's facts, from section 3 of SPEC.md. */
export const restaurant = {
  name: "Chez Lina",
  street: "12 rue de l’Exemple",
  city: "75000 Paris",
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("12 rue de l’Exemple, 75000 Paris")}`,
  phone: { label: "01 99 00 12 34", href: "tel:+33199001234" },
  lunch: ["12:00", "12:30", "13:00", "13:30"],
  dinner: ["19:30", "20:00", "20:30", "21:00"],
} as const;
