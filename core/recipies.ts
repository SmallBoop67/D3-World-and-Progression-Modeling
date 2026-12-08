export type RecipeEntry = {
  inputs: Record<string, number>;
  outputs: Record<string, number>;
};

export type Recipies = Record<string, RecipeEntry>;

export const RECIPES: Recipies = {
  Stick: {
    inputs: { Wood: 2 },
    outputs: { Stick: 1 },
  },
  Wooden_Pickaxe: {
    inputs: { Stick: 2, Wood: 3 },
    outputs: { Wooden_Pickaxe: 1 },
  },
  Stone_Pickaxe: {
    inputs: { Stick: 2, Stone: 3 },
    outputs: { Stone_Pickaxe: 1 },
  },
  Iron_Pickaxe: {
    inputs: { Stick: 2, Iron: 3 },
    outputs: { Iron_Pickaxe: 1 },
  },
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
