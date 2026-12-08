// The only folder allowed to import Phaser, and for one job: drawing the grid.
// Input, the HUD, sound, and the order of events all live outside it.
import Phaser from "phaser";
import type { Cell, GameEvent, GameState, Terrain } from "../../core/mod.ts";
import { cellKey, targetCell, terrainAt } from "../../core/mod.ts";

export const CELL_SIZE = 32;
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 600;
const WALK_MS = 120;
const BUMP_MS = 60;
const MARKER_COLOR = 0xf5e6a8;
export const BUMP_COLOR = 0xe0533d;
const EMPTIED_COLOR = 0x3b3a33;
export const COLLECT_COLOR = 0x00cc00;
const TERRAIN_COLORS: Record<Terrain, number> = {
  Water: 0x0099ff,
  Grassland: 0x5d9e4a,
  Stone_Quary: 0x6e6a66,
  Iron_Mines: 0xb3a186,
  Gold_Deposits: 0xb8a623,
};

// Enough cells to cover the view, plus a margin so that the camera can lag behind
// the player without showing an unpainted edge.
const CELLS_ACROSS = 16;
const CELLS_DOWN = 13;

function cellCenter({ x, y }: Cell): Cell {
  return {
    x: x * CELL_SIZE + CELL_SIZE / 2,
    y: y * CELL_SIZE + CELL_SIZE / 2,
  };
}

// One output of the presenter. It shows events; it decides nothing.
// Humble Object: http://xunitpatterns.com/Humble%20Object.html
export class GridView extends Phaser.Scene {
  private readonly seed: number;
  private readonly start: Cell;
  private readonly emptied = new Set<string>();
  private ground!: Phaser.GameObjects.Graphics;
  private marker!: Phaser.GameObjects.Arc;
  private target?: Phaser.GameObjects.Image;
  private readonly captured: boolean;
  onCreated: () => void = () => {};

  constructor(state: GameState) {
    super("grid");
    this.captured = state.captured;
    this.seed = state.seed;
    this.start = { ...state.player };
    for (const key of Object.keys(state.changed)) this.emptied.add(key);
  }

  preload() {
    this.load.image("target", "/game/assets/target.png");
  }

  create() {
    this.ground = this.add.graphics();
    const { x, y } = cellCenter(this.start);
    this.marker = this.add.circle(x, y, CELL_SIZE * 0.35, MARKER_COLOR);
    this.cameras.main.startFollow(this.marker, true, 0.2, 0.2);
    this.drawCellsAround(this.start);
    if (!this.captured) {
      const t = cellCenter(targetCell);
      this.target = this.add.image(t.x, t.y, "target").setDepth(1);
      this.target.setScale((CELL_SIZE * 1.5) / this.target.height);
    }
    this.fitToDisplay();
  }

  // Phaser has no device-pixel setting of its own. So the canvas backing store is
  // CSS size times devicePixelRatio, the CSS size stays put, and a camera zoom lets
  // all drawing stay in logical pixels. The media query fires when the ratio changes:
  // a move to another monitor, or browser zoom. The view's CSS size is fixed, so plain
  // window resizes need nothing here.
  private fitToDisplay() {
    const ratio = globalThis.devicePixelRatio || 1;
    this.scale.resize(
      Math.round(VIEW_WIDTH * ratio),
      Math.round(VIEW_HEIGHT * ratio),
    );
    this.scale.canvas.style.width = `${VIEW_WIDTH}px`;
    this.scale.canvas.style.height = `${VIEW_HEIGHT}px`;
    this.cameras.main.setZoom(ratio);
    matchMedia(`(resolution: ${ratio}dppx)`).addEventListener(
      "change",
      () => this.fitToDisplay(),
      { once: true },
    );
  }

  show(event: GameEvent): Promise<void> {
    switch (event.type) {
      case "moved":
        this.drawCellsAround(event.to);
        return this.walk(event.to);
      case "blocked":
        return this.bump(event.at, event.toward);
      case "gathered":
        this.emptied.add(cellKey(event.at));
        // Repaint now so the change shows at once. The player stands on this
        // cell, so it is also the center of the view.
        this.collect(COLLECT_COLOR);
        this.drawCellsAround(event.at);
        return Promise.resolve();
      case "gatherFailed":
        this.collect(BUMP_COLOR);
        return Promise.resolve();
      case "crafted":
        this.collect(COLLECT_COLOR);
        return Promise.resolve();
      case "craftFailed":
        this.collect(BUMP_COLOR);
        return Promise.resolve();
      case "caught":
        this.target?.destroy();
        return this.collect(COLLECT_COLOR);
      case "escaped":
      case "catchFailed":
        return this.collect(BUMP_COLOR);

      default:
        // A new event type fails to type-check here until it has a presentation.
        event satisfies never;
        return Promise.resolve();
    }
  }

  private walk(to: Cell): Promise<void> {
    return new Promise((done) => {
      this.tweens.add({
        targets: this.marker,
        ...cellCenter(to),
        duration: WALK_MS,
        onComplete: () => done(),
      });
    });
  }

  // Lurch part of the way toward the blocked cell, flash, and come back.
  private bump(at: Cell, toward: Cell): Promise<void> {
    const start = cellCenter(at);
    const target = cellCenter(toward);
    this.marker.setFillStyle(BUMP_COLOR);
    return new Promise((done) => {
      this.tweens.add({
        targets: this.marker,
        x: start.x + (target.x - start.x) * 0.3,
        y: start.y + (target.y - start.y) * 0.3,
        duration: BUMP_MS,
        yoyo: true,
        onComplete: () => {
          this.marker.setFillStyle(MARKER_COLOR);
          done();
        },
      });
    });
  }

  // Paint only what is near the camera. Asking the core again costs little, and
  // the world itself is never stored.
  private drawCellsAround({ x: centerX, y: centerY }: Cell) {
    this.ground.clear();
    for (let y = centerY - CELLS_DOWN; y <= centerY + CELLS_DOWN; y++) {
      for (let x = centerX - CELLS_ACROSS; x <= centerX + CELLS_ACROSS; x++) {
        const color = this.emptied.has(cellKey({ x, y }))
          ? EMPTIED_COLOR
          : TERRAIN_COLORS[terrainAt(this.seed, x, y)];
        this.ground.fillStyle(color);
        this.ground.fillRect(
          x * CELL_SIZE,
          y * CELL_SIZE,
          CELL_SIZE - 1,
          CELL_SIZE - 1,
        );
      }
    }
  }

  private collect(col: number): Promise<void> {
    this.marker.setFillStyle(col);
    return new Promise((done) => {
      this.tweens.add({
        targets: this.marker,
        x: this.marker.x + 1,
        y: this.marker.y + 1,
        duration: BUMP_MS,
        yoyo: true,
        onComplete: () => {
          this.marker.setFillStyle(MARKER_COLOR);
          done();
        },
      });
    });
  }
}

// Resolves once Phaser has booted and the scene exists. Phaser's input and audio
// are off: this project only asks it to draw.
export function startGridView(
  parent: HTMLElement,
  state: GameState,
): Promise<GridView> {
  return new Promise((ready) => {
    const view = new GridView(state);

    new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: VIEW_WIDTH,
      height: VIEW_HEIGHT,
      backgroundColor: "#14161a",
      banner: false,
      audio: { noAudio: true },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      scene: view,
      callbacks: {
        postBoot: () => ready(view),
      },
    });
  });
}
