import {
  cellKey,
  type GameEvent,
  type GameState,
  terrainAt,
} from "../core/mod.ts";

function element(id: string): HTMLElement {
  return document.getElementById(id)!;
}

function describe(event: GameEvent): string {
  switch (event.type) {
    case "moved":
      return `moved to ${event.to.x}, ${event.to.y}`;
    case "blocked":
      return `blocked by ${event.terrain} at ${event.toward.x}, ${event.toward.y}`;
    case "gathered":
      return `gathered ${event.amount} ${event.item} from ${event.terrain}`;
    case "gatherFailed":
      return event.reason === "emptied"
        ? `nothing left to gather on ${event.terrain}`
        : `nothing to gather on ${event.terrain}`;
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

  constructor(state: GameState) {
    this.seed = state.seed;
    // Nothing is playing yet, so reading the starting state is safe.
    for (const key of Object.keys(state.changed)) this.emptied.add(key);
    this.showPosition(state.player.x, state.player.y);
    this.list.id = "inventory";
    document.body.append(this.list);
  }

  show(event: GameEvent) {
    element("live").textContent = describe(event);
    if (event.type === "moved") this.showPosition(event.to.x, event.to.y);
    if (event.type === "gathered") {
      this.emptied.add(cellKey(event.at));
      // The player is standing here, so the readout changes right now.
      this.showPosition(event.at.x, event.at.y);
      this.addToInventory(event.item, event.amount);
    }
  }

  private showPosition(x: number, y: number) {
    element("position").textContent = `${x}, ${y}`;
    const terrain = terrainAt(this.seed, x, y);
    element("terrain").textContent = this.emptied.has(cellKey({ x, y }))
      ? `${terrain} (emptied)`
      : terrain;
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
  }
}
