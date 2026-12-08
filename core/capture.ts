import { gridValue } from "./terrain.ts";
import type { Cell, GameEvent, GameState } from "./mod.ts";
import type {} from "./rules.ts";

export type Ball = "Poke_Ball" | "Great_Ball" | "Ultra_Ball";
export const BALLS: Ball[] = ["Poke_Ball", "Great_Ball", "Ultra_Ball"];

export const CATCH_CHANCE: Record<Ball, number> = {
  Poke_Ball: 0.01,
  Great_Ball: 0.05,
  Ultra_Ball: 0.15,
};

export const targetCell: Cell = { x: 6, y: 7 };

export function tryCapture(state: GameState, ball: Ball): GameEvent[] | null {
  const target = targetCell;
  if (state.captured) return null;
  if (state.player.x !== target.x || state.player.y !== target.y) return null;
  if ((state.inventory[ball] ?? 0) < 1) {
    return [{ type: "catchFailed", reason: "noBall", ball }];
  }
  state.inventory[ball] -= 1;
  const chance = CATCH_CHANCE[ball];
  const roll = gridValue(state.seed + 99, state.attempts, 0);
  state.attempts += 1;
  if (roll < chance) {
    state.captured = true;
    return [{ type: "caught", ball, attempts: state.attempts }];
  }
  return [{ type: "escaped", ball, chance }];
}
