export type Dish = { name: string; description: string; price: number };

/** The dishes that introduce the restaurant. Each one is on the menu below. */
export const highlights = ["Onion soup", "steak frites", "crème caramel"];

/** Prices are in euros. The dishes and prices are invented, like the restaurant. */
export const menu = {
  starters: [
    {
      name: "Onion soup",
      description: "Beef broth, toasted bread, melted Comté",
      price: 11,
    },
    {
      name: "Leeks vinaigrette",
      description: "Mustard dressing, chopped egg, hazelnuts",
      price: 10,
    },
    {
      name: "Egg mayonnaise",
      description: "Soft-boiled eggs, chives, little gem",
      price: 8,
    },
    {
      name: "Country terrine",
      description: "Pork and pistachio, pickles, sourdough",
      price: 12,
    },
  ],
  mains: [
    {
      name: "Steak frites",
      description: "Grilled sirloin, hand-cut fries, pepper sauce",
      price: 26,
    },
    {
      name: "Beef bourguignon",
      description: "Slow-cooked in red wine, carrots, mushrooms",
      price: 24,
    },
    {
      name: "Roast chicken",
      description: "Thyme, small potatoes, vegetables, gravy",
      price: 22,
    },
    {
      name: "Trout with brown butter",
      description: "Capers, lemon, steamed potatoes",
      price: 23,
    },
    {
      name: "Parisian gnocchi",
      description: "Baked choux gnocchi, spinach, Comté",
      price: 19,
    },
  ],
  desserts: [
    {
      name: "Crème caramel",
      description: "Whipped cream, biscuit crumbs",
      price: 9,
    },
    {
      name: "Apple tart",
      description: "Thin and warm, with crème fraîche",
      price: 10,
    },
    {
      name: "Chocolate mousse",
      description: "Dark chocolate, sea salt",
      price: 9,
    },
  ],
} satisfies Record<string, Dish[]>;
