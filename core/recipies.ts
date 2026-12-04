export type RecipeEntry = {
  inputs: Record<string, number>;
  outputs: Record<string, number>;
};

export type Recipies = Record<string, RecipeEntry>;

export const RECIPES: Recipies = {
  plank: {
    inputs: { Wood: 2 },
    outputs: { wooden_plank: 1 },
  },
  stick: {
    inputs: { Wood: 2 },
    outputs: { wooden_plank: 1 },
  },
  wooden_pickaxe: {
    inputs: { wooden_plank: 6, stick: 2 },
    outputs: { wooden_pickaxe: 1 },
  },
  stone_pickaxe: {
    inputs: { stone: 6, stick: 2 },
    outputs: { stone_pickaxe: 1 },
  },
  iron_pickaxe: {
    inputs: { iron: 6, stick: 2 },
    outputs: { iron_pickaxe: 1 },
  },
  Anvil: {
    inputs: { iron: 20, stone: 10, iron_pickaxe: 1 },
    outputs: { Anvil: 1 },
  },
  iron_mallet: {
    inputs: { iron: 3, stick: 1, iron_pickaxe: 1 },
    outputs: { iron_mallet: 1 },
  },
  golden_crown: {
    inputs: { gold: 10, iron: 20, Anvil: 1, iron_mallet: 1 },
    outputs: { golden_crown: 1 },
  },
};
