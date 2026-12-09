import { assert, assertEquals } from "@std/assert";
import { apply, newGame } from "./rules.ts";
import { RECIPES } from "./recipies.ts";

// Each test has a Given-When-Then shape: https://martinfowler.com/bliki/GivenWhenThen.html
const SEED = 121;

Deno.test("crafting a name that is not a recipe fails and changes nothing", () => {
  const state = newGame(SEED);
  const snapshot = JSON.parse(JSON.stringify(state));

  const events = apply(state, { type: "craft", recipe: "no_such_recipe" });

  assertEquals(state, snapshot);
  assertEquals(events, [{
    type: "craftFailed",
    recipe: "no_such_recipe",
    reason: "unknownRecipe",
  }]);
});

// RED: "toString" is on every object's prototype, so the table "has" it.
Deno.test("a name from Object's prototype is not a recipe either", () => {
  for (const name of ["toString", "constructor", "hasOwnProperty"]) {
    const state = newGame(SEED);
    const snapshot = JSON.parse(JSON.stringify(state));

    const events = apply(state, { type: "craft", recipe: name });

    assertEquals(state, snapshot);
    assertEquals(events, [{
      type: "craftFailed",
      recipe: name,
      reason: "unknownRecipe",
    }]);
  }
});

Deno.test("crafting without the inputs fails and changes nothing", () => {
  const [name] = Object.keys(RECIPES);
  const state = newGame(SEED);
  const snapshot = JSON.parse(JSON.stringify(state));

  const events = apply(state, { type: "craft", recipe: name });

  assertEquals(state, snapshot);
  assertEquals(events, [{
    type: "craftFailed",
    recipe: name,
    reason: "missingInputs",
    missingInputs: { ...RECIPES[name].inputs },
  }]);
});

// RED: the event holds the recipe table's own objects, so changing the event
// changes the recipe. Aliasing Bug: https://martinfowler.com/bliki/AliasingBug.html
Deno.test("a crafted event keeps its own copy of the recipe", () => {
  const [name] = Object.keys(RECIPES);
  const recipe = RECIPES[name];
  const original = JSON.parse(JSON.stringify(recipe));
  const state = newGame(SEED);
  state.inventory = { ...recipe.inputs };

  const [event] = apply(state, { type: "craft", recipe: name });
  assert(event.type === "crafted");
  for (const item of Object.keys(event.outputs)) event.outputs[item] += 100;
  for (const item of Object.keys(event.inputs)) event.inputs[item] += 100;

  assertEquals(JSON.parse(JSON.stringify(RECIPES[name])), original);
});
