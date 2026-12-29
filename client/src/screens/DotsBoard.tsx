import { useEffect, useState } from "react";
import { socket, type State } from "../socket";

const COLORS = ["#0077b6", "#c9184a", "#2b9348", "#b35c00"];
const S = 60;

export default function DotsBoard({ state, you }: { state: State; you: string }) {
  const g = state.game!;
  const over = g.boxes.every(r => r.every(b => b.owner));
  const myTurn = !over && g.players[g.turn] === you;
  const name = (id: string) => state.players.find(p => p.id === id)?.name ?? "?";
  const color = (id: string) => COLORS[g.players.indexOf(id)];
  const best = Math.max(...Object.values(g.scores));
  const winners = g.players.filter(p => g.scores[p] === best).map(name);

  const [left, setLeft] = useState(10);
  useEffect(() => {
    setLeft(10);
    const t = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [state.turnEndsAt]);

  function line(key: string, x1: number, y1: number, x2: number, y2: number) {
    const taken = g.lines.includes(key);
    const at = { x1, y1, x2, y2, strokeLinecap: "round" as const };
    return (
      <g key={key} onClick={() => myTurn && !taken && socket.emit("move", key)}>
        <line {...at} stroke={taken ? "#111827" : "#d1d5db"} strokeWidth={6} />
        <line {...at} stroke="transparent" strokeWidth={22} />
      </g>
    );
  }

  return (
    <main>
        {g.players.length < state.players.length && <p>Round {state.round}</p>}
        <h2>{over ? `${winners.join(" & ")} ${winners.length > 1 ? "tie" : "wins"}`
        : myTurn ? `Your turn (${left}s)` : `${name(g.players[g.turn])}'s turn (${left}s)`}</h2>
        <svg viewBox={`-12 -12 ${g.cols * S + 24} ${g.rows * S + 24}`}>
        {g.boxes.map((row, r) => row.map((b, c) => b.owner && (
          <g key={`${r}-${c}`}>
            <rect x={c * S} y={r * S} width={S} height={S} fill={color(b.owner)} opacity={0.9} />
            <text x={c * S + S / 2} y={r * S + S / 2 + 6} textAnchor="middle" fill="#fff">
              {b.value === 3 ? "+3" : b.value}
            </text>
          </g>
        )))}
        {Array.from({ length: g.rows + 1 }, (_, r) => Array.from({ length: g.cols }, (_, c) =>
          line(`h:${r}:${c}`, c * S, r * S, (c + 1) * S, r * S)))}
        {Array.from({ length: g.rows }, (_, r) => Array.from({ length: g.cols + 1 }, (_, c) =>
          line(`v:${r}:${c}`, c * S, r * S, c * S, (r + 1) * S)))}
      </svg>
      {g.players.map(p => (
        <div key={p} style={{ color: color(p) }}>{name(p)}: {g.scores[p]}</div>
      ))}
      {over && state.done && you === state.hostId &&
        <button onClick={() => socket.emit("start")}>Play again</button>}

      {over && state.done && you === state.hostId &&
        <button onClick={() => socket.emit("lobby")}>Back to games</button>}

    </main>
  );
}