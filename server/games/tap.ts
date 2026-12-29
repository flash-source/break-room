import { randomInt } from "node:crypto";

export type Tap = { lit: number; scores: Record<string, number>; endsAt: number; over: boolean };

export const createTap = (ids: string[]): Tap => ({
  lit: randomInt(9), over: false, endsAt: Date.now() + 30_000,
  scores: Object.fromEntries(ids.map(id => [id, 0])),
});

export function tapTile(g: Tap, id: string, tile: number) {
  if (g.over || !(id in g.scores)) return false;
  if (tile === g.lit) {
    g.scores[id] += 1;
    g.lit = (g.lit + 1 + randomInt(8)) % 9;
  } else g.scores[id] -= 1;
  return true;
}