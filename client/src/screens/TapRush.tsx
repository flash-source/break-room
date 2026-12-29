import { useEffect, useState } from "react";
import { socket, type State } from "../socket";

export default function TapRush({ state, you }: { state: State; you: string }) {
  const t = state.tap!;
  const [left, setLeft] = useState(30);
  useEffect(() => {
    const end = Date.now() + t.msLeft;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [t.msLeft]);

  const ranked = [...state.players].sort((a, b) => (t.scores[b.id] ?? 0) - (t.scores[a.id] ?? 0));

  return (
    <main>
      <h2>{t.over ? "Time's up" : `Tap the lit tile (${left}s)`}</h2>
      {!t.over && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <button key={i} onPointerDown={() => socket.emit("tap", i)}
              style={{ aspectRatio: "1", background: i === t.lit ? "#ffd166" : "#333" }} />
          ))}
        </div>
      )}
      {ranked.map(p => <div key={p.id}>{p.name}: {t.scores[p.id] ?? 0}</div>)}
      {t.over && you === state.hostId && <>
        <button onClick={() => socket.emit("startTap")}>Play again</button>
        <button onClick={() => socket.emit("start")}>Play Dots and Boxes</button>
      </>}
    </main>
  );
}