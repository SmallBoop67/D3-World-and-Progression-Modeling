import { type GameState, newGame } from "./rules.ts";
import { type Terrain, terrainAt } from "./terrain.ts";

// A state with the player standing on the first cell of row 0 whose terrain
// matches. Searching keeps tests honest if the terrain formula changes.
export function standingOn(
  seed: number,
  wanted: (terrain: Terrain) => boolean,
): GameState {
  for (let x = 2; x < 10_000; x++) {
    if (wanted(terrainAt(seed, x, 0))) {
      return { ...newGame(seed), player: { x, y: 0 } };
    }
  }
  throw new Error("Found no suitable cell on this row.");
}
