// The rules of the game. There is no clock here: a command updates the state at
// once, and the events it returns are a record of what happened. Whoever called
// apply() decides how, or whether, to show them over time.

import {
  canEnter,
  isPassable,
  type Terrain,
  terrainAt,
  YIELDS,
} from "./terrain.ts";
import { RECIPES } from "./recipies.ts";
import { type Ball, tryCapture } from "./capture.ts";

export type Cell = { x: number; y: number };

export type Direction = "north" | "south" | "east" | "west";

// Plain data that survives JSON. Terrain is absent because the seed can recompute
// it: besides the seed, only what the player has caused belongs here.
export type GameState = {
  seed: number;
  player: Cell;
  inventory: Record<string, number>;
  changed: Record<string, string>;
  captured: boolean;
  attempts: number;
};

// Command: https://gameprogrammingpatterns.com/command.html
export type Command =
  | { type: "move"; direction: Direction }
  | { type: "gather"; ball?: Ball }
  | { type: "craft"; recipe: string };

// Domain Event: https://martinfowler.com/eaaDev/DomainEvent.html
export type GameEvent =
  | { type: "moved"; from: Cell; to: Cell }
  | { type: "blocked"; at: Cell; toward: Cell; terrain: Terrain }
  | {
    type: "gathered";
    at: Cell;
    terrain: Terrain;
    items: Record<string, number>;
  }
  | {
    type: "gatherFailed";
    at: Cell;
    terrain: Terrain;
    reason: "nothing" | "emptied";
  }
  | {
    type: "crafted";
    recipe: string;
    inputs: Record<string, number>;
    outputs: Record<string, number>;
  }
  | {
    type: "craftFailed";
    recipe: string;
    reason: "missingInputs" | "unknownRecipe";
    missingInputs?: Record<string, number>;
  }
  | { type: "caught"; ball: Ball; attempts: number }
  | { type: "escaped"; ball: Ball; chance: number }
  | { type: "catchFailed"; reason: "noBall"; ball: Ball };

const STEPS: Record<Direction, Cell> = {
  north: { x: 0, y: -1 },
  south: { x: 0, y: 1 },
  east: { x: 1, y: 0 },
  west: { x: -1, y: 0 },
};

// Singleton, avoided on purpose: tests make as many games as they need. https://gameprogrammingpatterns.com/singleton.html
export function newGame(seed: number): GameState {
  return {
    seed,
    player: { x: 0, y: 0 },
    inventory: {},
    changed: {},
    captured: false,
    attempts: 0,
  };
}

// The single way in. It updates the state it is given and returns the events.
export function apply(state: GameState, command: Command): GameEvent[] {
  if (state.captured) return [];
  switch (command.type) {
    case "move":
      return move(state, command.direction);
    case "gather":
      return gather(state, command.ball ?? "Poke_Ball");
    case "craft":
      return craft(state, command.recipe);
  }
}

function move(state: GameState, direction: Direction): GameEvent[] {
  const step = STEPS[direction];
  // Events are retained and played back later, while state keeps changing. So an
  // event gets cells of its own, never an object that state still holds.
  // Aliasing Bug: https://martinfowler.com/bliki/AliasingBug.html
  // Cells in events act as a Value Object: https://martinfowler.com/bliki/ValueObject.html
  const from = { ...state.player };
  const to = { x: from.x + step.x, y: from.y + step.y };
  const terrain = terrainAt(state.seed, to.x, to.y);
  if (!isPassable(terrain) || !canEnter(state.inventory, terrain)) {
    return [{ type: "blocked", at: from, toward: to, terrain }];
  }
  state.player.x = to.x;
  state.player.y = to.y;
  return [{ type: "moved", from, to }];
}

function gather(state: GameState, ball: Ball): GameEvent[] {
  // As in move(), the event gets its own copy of the cell.
  const capture = tryCapture(state, ball);
  if (capture) return capture;
  const at = { ...state.player };
  const { terrain, emptied } = cellNow(state, at);
  if (emptied) {
    return [{ type: "gatherFailed", at, terrain, reason: "emptied" }];
  }
  const drops = YIELDS[terrain];
  if (drops === null) {
    return [{ type: "gatherFailed", at, terrain, reason: "nothing" }];
  }
  for (const [item, amount] of Object.entries(drops)) {
    state.inventory[item] = (state.inventory[item] ?? 0) + amount;
  }
  state.changed[cellKey(at)] = "emptied";
  return [{ type: "gathered", at, terrain, items: { ...drops } }];
}

export function cellKey(c: Cell): string {
  return `${c.x},${c.y}`;
}

// The terrain the seed gives, combined with what the player has changed.
export function cellNow(
  state: GameState,
  cell: Cell,
): { terrain: Terrain; emptied: boolean } {
  return {
    terrain: terrainAt(state.seed, cell.x, cell.y),
    emptied: state.changed[cellKey(cell)] === "emptied",
  };
}

function craft(state: GameState, recipeName: string): GameEvent[] {
  const recipe = RECIPES[recipeName];
  if (Object.hasOwn(RECIPES, recipeName) === false) {
    return [{
      type: "craftFailed",
      recipe: recipeName,
      reason: "unknownRecipe",
    }];
  }
  for (const [item, amount] of Object.entries(recipe.inputs)) {
    if ((state.inventory[item] ?? 0) < amount) {
      return [{
        type: "craftFailed",
        recipe: recipeName,
        reason: "missingInputs",
        missingInputs: whatIsMissing(state, recipe),
      }];
    }
  }
  for (const [item, amount] of Object.entries(recipe.inputs)) {
    state.inventory[item] -= amount;
  }
  for (const [item, amount] of Object.entries(recipe.outputs)) {
    state.inventory[item] = (state.inventory[item] ?? 0) + amount;
  }
  return [{
    type: "crafted",
    recipe: recipeName,
    inputs: { ...recipe.inputs },
    outputs: { ...recipe.outputs },
  }];
}

export function whatIsMissing(
  state: GameState,
  recipe: { inputs: Record<string, number> },
): Record<string, number> {
  const missing: Record<string, number> = {};
  for (const [item, amount] of Object.entries(recipe.inputs)) {
    const have = state.inventory[item] ?? 0;
    if (have < amount) missing[item] = amount - have;
  }
  return missing;
}
