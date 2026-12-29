import { createRequire } from "node:module";
import { randomInt } from "node:crypto";

const { Country, State, City } = createRequire(import.meta.url)("country-state-city");

const clean = (s: string) =>
  s.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");

const places = new Set<string>(["bombay", "calcutta", "madras", "bangalore", "gurgaon"]);
for (const c of Country.getAllCountries()) places.add(clean(c.name));
for (const s of State.getAllStates()) places.add(clean(s.name));
for (const c of City.getAllCities()) places.add(clean(c.name));
places.delete("");

const LETTERS = "ABCDEFGHIJKLMNPRSTUV";

export type Atlas = {
  letter: string; round: number; over: boolean; endsAt: number; last: string;
  scores: Record<string, number>; used: Set<string>;
};

export const createAtlas = (ids: string[]): Atlas => ({
  letter: "", round: 0, over: false, endsAt: 0, last: "", used: new Set(),
  scores: Object.fromEntries(ids.map(id => [id, 0])),
});

export function nextLetter(g: Atlas) {
  if (g.round === 8) { g.over = true; return; }
  g.round += 1;
  g.letter = LETTERS[randomInt(LETTERS.length)];
  g.endsAt = Date.now() + 15_000;
}

export function answer(g: Atlas, id: string, text: string) {
  const word = clean(text);
  if (g.over || !(id in g.scores) || !word.startsWith(g.letter.toLowerCase())
    || !places.has(word) || g.used.has(word)) return false;
  g.used.add(word);
  g.scores[id] += 1;
  g.last = text.trim().slice(0, 40);
  return true;
}

export const publicAtlas = ({ used, ...g }: Atlas) =>
  ({ ...g, msLeft: g.endsAt - Date.now() });