import { assertEquals } from "@std/assert";
import { apply, cellKey, cellNow } from "./rules.ts";
import { YIELDS } from "./terrain.ts";
import { standingOn } from "./test_helpers.ts";

const SEED = 121;

Deno.test("gathering on a yielding cell adds the item and empties the cell", () => {
  const state = standingOn(SEED, (t) => YIELDS[t] !== null);
  const at = { ...state.player };
  const { terrain } = cellNow(state, at);
  const yields = YIELDS[terrain]!;

  const events = apply(state, { type: "gather" });

  assertEquals(state.inventory, { [yields.item]: yields.amount });
  assertEquals(cellNow(state, at).emptied, true);
  assertEquals(events, [{
    type: "gathered",
    at,
    terrain,
    item: yields.item,
    amount: yields.amount,
  }]);
});

Deno.test("gathering twice from one cell gives nothing the second time", () => {
  const state = standingOn(SEED, (t) => YIELDS[t] !== null);
  const at = { ...state.player };
  const { terrain } = cellNow(state, at);

  apply(state, { type: "gather" });
  const afterFirst = JSON.parse(JSON.stringify(state));
  const events = apply(state, { type: "gather" });

  assertEquals(state, afterFirst);
  assertEquals(events, [{
    type: "gatherFailed",
    at,
    terrain,
    reason: "emptied",
  }]);
});

Deno.test("a failed gather on a cell with nothing changes nothing", () => {
  // Diamonds yield nothing. The player cannot walk onto one, but state is plain
  // data, so a test can put the player there.
  const state = standingOn(SEED, (t) => YIELDS[t] === null);
  const snapshot = JSON.parse(JSON.stringify(state));
  const at = { ...state.player };
  const { terrain } = cellNow(state, at);

  const events = apply(state, { type: "gather" });

  assertEquals(state, snapshot);
  assertEquals(events, [{
    type: "gatherFailed",
    at,
    terrain,
    reason: "nothing",
  }]);
});

Deno.test("saved state holds only the cells that changed", () => {
  const state = standingOn(SEED, (t) => YIELDS[t] !== null);
  const key = cellKey(state.player);

  apply(state, { type: "gather" });
  const copy = JSON.parse(JSON.stringify(state));

  assertEquals(copy, state);
  assertEquals(Object.keys(copy.changed), [key]);
});

Deno.test("a gathered event keeps its cell while the player moves on", () => {
  const state = standingOn(SEED, (t) => YIELDS[t] !== null);
  const at = { ...state.player };

  const events = apply(state, { type: "gather" });
  state.player.x += 1;

  assertEquals(events[0].type, "gathered");
  assertEquals((events[0] as { at: unknown }).at, at);
});
