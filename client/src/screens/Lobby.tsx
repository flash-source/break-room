import { QRCodeSVG } from "qrcode.react";
import { socket, type State } from "../socket";

export default function Lobby({ state, you }: { state: State; you: string }) {
  const n = state.players.length;
  if (state.game) return <main><h2>Game started</h2></main>;
  return (
    <main>
      <h2>Room {state.code}</h2>
      <QRCodeSVG value={`${location.origin}/?room=${state.code}`} marginSize={2} />
      <ul>{state.players.map(p => <li key={p.id}>{p.name}</li>)}</ul>
      {you === state.hostId
        ? <button disabled={n < 2 || n > 4} onClick={() => socket.emit("start")}>Start</button>
        : <p>Waiting for the host</p>}
    </main>
  );
}