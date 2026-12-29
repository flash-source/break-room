import { randomInt } from "node:crypto";
import { createGame, type Dots } from "./games/dots.js";

export type Match = { game: Dots; timer?: NodeJS.Timeout; turnEndsAt?: number };

export function makeMatches(ids: string[]): Match[] {
  const list = [...ids];
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  const n = Math.ceil(list.length / 4);
  return Array.from({ length: n }, (_, k) =>
    ({ game: createGame(list.filter((_, i) => i % n === k)) }));
}

export function leaders(g: Dots) {
  const best = Math.max(...Object.values(g.scores));
  return g.players.filter(p => g.scores[p] === best);
}