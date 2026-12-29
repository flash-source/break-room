import { useEffect, useState } from "react";
import { socket, type State } from "../socket";
import Results from "./Results";

export default function Atlas({ state, you }: { state: State; you: string }) {
  const a = state.atlas!;
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [left, setLeft] = useState(15);

  useEffect(() => { setText(""); setError(""); }, [a.round]);
  useEffect(() => {
    const end = Date.now() + a.msLeft;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [a.msLeft]);

  const send = () => socket.emit("answer", text,
    (ok: boolean) => setError(ok ? "" : "Not accepted"));

  if (a.over) return <Results state={state} you={you} scores={a.scores} again="startAtlas" />;

  return (
    <main>
      {a.over ? <h2>Atlas over</h2> : <>
        <h2>Round {a.round}/8 ({left}s)</h2>
        <h1 style={{ fontSize: 96, margin: 0, textAlign: "center" }}>{a.letter}</h1>
        <input value={text} placeholder="Country, state or city" autoFocus
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()} />
        <button onClick={send}>Send</button>
        <p>{error}</p>
      </>}
      {a.last && <p>Last point: {a.last}</p>}
      {state.players.map(p => <div key={p.id}>{p.name}: {a.scores[p.id] ?? 0}</div>)}
      {a.over && you === state.hostId && <>
        <button onClick={() => socket.emit("startAtlas")}>Play again</button>
        <button onClick={() => socket.emit("start")}>Play Dots and Boxes</button>
      </>}
    </main>
  );
}