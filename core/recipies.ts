export type RecipeEntry = {
  inputs: Record<string, number>;
  outputs: Record<string, number>;
};

export type Recipies = Record<string, RecipeEntry>;

export const RECIPES: Recipies = {
  Poke_Ball: {
    inputs: { Apricorn: 4, Stone: 1 },
    outputs: { Poke_Ball: 1 },
  },
  Great_Ball: {
    inputs: { Apricorn: 4, Iron: 1, Poke_Ball: 1 },
    outputs: { Great_Ball: 1 },
  },
  Ultra_Ball: {
    inputs: { Apricorn: 4, Gold: 1, Great_Ball: 1 },
    outputs: { Ultra_Ball: 1 },
  },
};
