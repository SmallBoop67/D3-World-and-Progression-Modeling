// The world is a pure function of a seed and coordinates. Nothing here is stored,
// so the world can be effectively unbounded while saved state stays small.

export type Terrain =
  | "Water"
  | "Grassland"
  | "Stone_Quary"
  | "Iron_Mines"
  | "Gold_Deposits";

export function terrainAt(seed: number, x: number, y: number): Terrain {
  const raw = 0.65 * noise(seed, x, y, 9) + 0.35 * noise(seed + 1, x, y, 3);
  const height = 0.5 + (raw - 0.5) * Math.min(1, Math.hypot(x, y) / 10);
  if (height < 0.15) return "Water";
  if (height < 0.30) return "Iron_Mines";
  if (height > 0.80) return "Gold_Deposits";
  return noise(seed + 2, x, y, 6) < 0.70 ? "Grassland" : "Stone_Quary";
}

export const REQUIRED_TOOL: Partial<Record<Terrain, string>> = {
  Stone_Quary: "Wooden_Pickaxe",
  Iron_Mines: "Stone_Pickaxe",
  Gold_Deposits: "Iron_Pickaxe",
};

export function isPassable(terrain: Terrain): boolean {
  return terrain !== "Water";
}

export function canEnter(
  inventory: Record<string, number>,
  terrain: Terrain,
): boolean {
  const tool = REQUIRED_TOOL[terrain];
  return !tool || (inventory[tool] ?? 0) > 0;
}
export type Drops = Record<string, number>;

export const YIELDS: Record<Terrain, Drops | null> = {
  Water: null,
  Grassland: { Apricorn: 2, Wood: 1 },
  Stone_Quary: { Stone: 1 },
  Iron_Mines: { Iron: 1 },
  Gold_Deposits: { Gold: 1 },
};

// Value noise: random numbers at coarse grid points, blended between them, so
// that terrain forms regions instead of static.
function noise(seed: number, x: number, y: number, scale: number): number {
  const left = Math.floor(x / scale);
  const top = Math.floor(y / scale);
  const blendX = smooth(x / scale - left);
  const blendY = smooth(y / scale - top);
  return mix(
    mix(gridValue(seed, left, top), gridValue(seed, left + 1, top), blendX),
    mix(
      gridValue(seed, left, top + 1),
      gridValue(seed, left + 1, top + 1),
      blendX,
    ),
    blendY,
  );
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// A hash, not a generator: the same inputs give the same number in [0, 1), with
// no memory of earlier calls.
export function gridValue(seed: number, x: number, y: number): number {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(x, 0x85ebca6b) ^
    Math.imul(y, 0xc2b2ae35);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  return ((hash ^ (hash >>> 15)) >>> 0) / 2 ** 32;
}
