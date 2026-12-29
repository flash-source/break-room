export type Box = { owner: string | null; value: 1 | 3 | -1 };
export type Dots = {
  rows: number; cols: number;
  players: string[]; turn: number;
  lines: Set<string>; 
  boxes: Box[][];
  scores: Record<string, number>;
};

export function createGame(players: string[], rows = 4, cols = 4): Dots {
  const boxes = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, (): Box => {
      const x = Math.random();
      return { owner: null, value: x < 0.15 ? 3 : x < 0.3 ? -1 : 1 };
    }));
  return { rows, cols, players, turn: 0, lines: new Set(), boxes,
    scores: Object.fromEntries(players.map(p => [p, 0])) };
}

function isValid(g: Dots, key: string) {
  const m = /^([hv]):(\d+):(\d+)$/.exec(key);
  if (!m) return false;
  const r = Number(m[2]), c = Number(m[3]);
  return m[1] === "h" ? r <= g.rows && c < g.cols : r < g.rows && c <= g.cols;
}

export function play(g: Dots, player: string, key: string): boolean {
  if (g.players[g.turn] !== player || !isValid(g, key) || g.lines.has(key))
    return false;
  g.lines.add(key);
  let claimed = false;
  g.boxes.forEach((row, r) => row.forEach((box, c) => {
    const sides = [`h:${r}:${c}`, `h:${r + 1}:${c}`, `v:${r}:${c}`, `v:${r}:${c + 1}`];
    if (!box.owner && sides.every(s => g.lines.has(s))) {
      box.owner = player;
      g.scores[player] += box.value;
      claimed = true;
    }
  }));
  if (!claimed) skipTurn(g);
  return true;
}

export function skipTurn(g: Dots) {
  g.turn = (g.turn + 1) % g.players.length;
}

export const isOver = (g: Dots) =>
  g.boxes.every(row => row.every(b => b.owner));

export const publicState = (g: Dots) => ({
  ...g,
  lines: [...g.lines],
  boxes: g.boxes.map(row => row.map(b =>
    b.owner ? b : { owner: null, value: null })),
});