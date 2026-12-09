import {
  type Ball,
  BALLS,
  CATCH_CHANCE,
  cellKey,
  type GameEvent,
  type GameState,
  RECIPES,
  terrainAt,
} from "../core/mod.ts";

import { REQUIRED_TOOL } from "../core/terrain.ts";

import { BUMP_COLOR, COLLECT_COLOR } from "./grid/grid_view.ts";
function element(id: string): HTMLElement {
  return document.getElementById(id)!;
}

function describe(event: GameEvent): string {
  switch (event.type) {
    case "moved":
      return `moved to ${event.to.x}, ${event.to.y}`;
    case "blocked": {
      const tool = REQUIRED_TOOL[event.terrain];
      return tool
        ? `blocked by ${event.terrain}: needs ${tool}`
        : `blocked by ${event.terrain} at ${event.toward.x}, ${event.toward.y}`;
    }
    case "gathered":
      return `gathered ${
        Object.entries(event.items).map(([i, a]) => `${a} ${i}`).join(", ")
      } from ${event.terrain}`;
    case "gatherFailed":
      return event.reason === "emptied"
        ? `nothing left to gather on ${event.terrain.replace("_", " ")}`
        : `nothing to gather on ${event.terrain.replace("_", " ")}`;
    case "crafted":
      return `crafted ${event.recipe.replace("_", " ")} from ${
        Object.entries(event.inputs)
          .map(([item, amount]) => `${amount} ${item}`)
          .join(", ")
      }`;
    case "craftFailed":
      return event.reason === "missingInputs"
        ? `cannot craft ${event.recipe.replace("_", " ")}: missing ${
          Object.entries(event.missingInputs ?? 0).map(([item, amount]) =>
            `${amount} ${item}`
          ).join(", ")
        }`
        : `cannot craft ${event.recipe.replace("_", " ")}: unknown recipe`;

    case "caught":
      return `caught it with a ${
        event.ball.replace("_", " ")
      } after ${event.attempts} tries!`;
    case "escaped":
      return `it broke free from the ${event.ball.replace("_", " ")} (${
        Math.round(event.chance * 100)
      }% chance)`;
    case "catchFailed":
      return `no ${event.ball.replace("_", " ")} left`;
  }
}

// The readout, as ordinary page elements that CSS can style and that assistive
// tools can read. It changes only as events play.
export class Hud {
  private readonly seed: number;
  // Cells this HUD has been told are emptied. It fills only from events, never
  // by asking the core, because the core may be ahead of what has played.
  private readonly emptied = new Set<string>();
  private readonly inventory = new Map<string, number>();
  private readonly list = document.createElement("ul");
  private readonly craftButtons: {
    button: HTMLButtonElement;
    inputs: Record<string, number>;
  }[] = [];

  constructor(
    state: GameState,
    onCraft: (recipe: string) => void,
    onSelectBall: (ball: Ball) => void,
  ) {
    this.seed = state.seed;
    for (const key of Object.keys(state.changed)) this.emptied.add(key);
    this.showPosition(state.player.x, state.player.y);

    this.list.id = "inventory";
    element("hud").append(this.list);
    for (const [item, amount] of Object.entries(state.inventory)) {
      this.addToInventory(item, amount);
    }

    const crafting = document.createElement("div");
    crafting.id = "crafting";
    for (const [name, recipe] of Object.entries(RECIPES)) {
      const button = document.createElement("button");
      button.style.display = "block";
      button.style.marginBottom = "0.5rem";
      button.type = "button";
      const cost = Object.entries(recipe.inputs)
        .map(([item, amount]) => `${amount} ${item}`)
        .join(", ");
      button.textContent = `Craft ${name.replace("_", " ")}: (${cost})`;
      button.addEventListener("click", (event) => {
        onCraft(name);
        if (event.detail > 0) button.blur();
      });
      crafting.append(button);
      this.craftButtons.push({ button, inputs: recipe.inputs });
    }
    this.colorCraftButtons();

    element("hud").append(crafting);

    const balls = document.createElement("div");
    const ballButtons = new Map<Ball, HTMLButtonElement>();
    const highlight = (ball: Ball) => {
      for (const [b, btn] of ballButtons) {
        btn.style.outline = b === ball ? "3px solid #fff" : "none";
      }
    };
    const pick = (ball: Ball) => {
      onSelectBall(ball);
      highlight(ball);
    };
    for (const ball of BALLS) {
      const button = document.createElement("button");
      button.type = "button";
      button.style.display = "block";
      button.style.marginBottom = "0.5rem";
      button.textContent = `${ball.replace("_", " ")} (${
        Math.round(CATCH_CHANCE[ball] * 100)
      }% catch)`;
      button.addEventListener("click", (event) => {
        pick(ball);
        if (event.detail > 0) button.blur();
      });
      ballButtons.set(ball, button);
      balls.append(button);
    }
    element("hud").append(balls);
    highlight("Poke_Ball");
  }

  show(event: GameEvent) {
    element("live").textContent = describe(event);
    if (event.type === "moved") this.showPosition(event.to.x, event.to.y);
    if (event.type === "gathered") {
      this.emptied.add(cellKey(event.at));
      this.showPosition(event.at.x, event.at.y);
      for (const [item, amount] of Object.entries(event.items)) {
        this.addToInventory(item, amount);
      }
    }
    if (event.type === "crafted") {
      for (const [item, amount] of Object.entries(event.inputs)) {
        this.addToInventory(item, -amount);
      }
      for (const [item, amount] of Object.entries(event.outputs)) {
        this.addToInventory(item, amount);
      }
    }
    if (event.type === "escaped") {
      this.addToInventory(event.ball, -1);
    }
    if (event.type === "caught") {
      this.addToInventory(event.ball, -1);

      const image = document.createElement("img");
      image.src = "/game/assets/vicroy.webp";
      Object.assign(image.style, {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "90vw",
        zIndex: "1000",
      });
      document.body.append(image);
    }
  }

  private showPosition(x: number, y: number) {
    element("position").textContent = `${x}, ${y}`;
    const terrain = terrainAt(this.seed, x, y);
    element("terrain").textContent = this.emptied.has(cellKey({ x, y }))
      ? `${terrain.replace("_", " ")} (emptied)`
      : terrain.replace("_", " ");
  }

  private addToInventory(item: string, amount: number) {
    const total = (this.inventory.get(item) ?? 0) + amount;
    this.inventory.set(item, total);

    let row = Array.from(this.list.querySelectorAll("li")).find(
      (li) => li.dataset.resource === item,
    );
    if (!row) {
      row = document.createElement("li");
      row.dataset.resource = item;
      this.list.append(row);
    }
    row.textContent = `${item}: ${total}`;
    this.colorCraftButtons();
  }

  private colorCraftButtons() {
    for (const { button, inputs } of this.craftButtons) {
      const canCraft = Object.entries(inputs).every(
        ([item, amount]) => (this.inventory.get(item) ?? 0) >= amount,
      );
      button.style.backgroundColor = colNumToString(
        canCraft ? COLLECT_COLOR : BUMP_COLOR,
      );
    }
  }
}

function colNumToString(color: number): string {
  return `#${color.toString(16).padStart(6, "0")}`;
}
