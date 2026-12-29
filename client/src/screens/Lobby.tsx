import { QRCodeSVG } from "qrcode.react";
import { socket, type State } from "../socket";
import DotsBoard from "./DotsBoard";
import TapRush from "./TapRush";
import Atlas from "./Atlas";

export default function Lobby({ state, you }: { state: State; you: string }) {
  const n = state.players.length;
  if (state.tap) return <TapRush state={state} you={you} />;
  if (state.game) return <DotsBoard state={state} you={you} />;
  if (state.atlas) return <Atlas state={state} you={you} />;
  return (
    <main>
      <img className="logo" src="/logo.png" alt="breakroom" />
      <h2>Room {state.code}</h2>
      <QRCodeSVG value={`${location.origin}/?room=${state.code}`} marginSize={2} />
      <ul>{state.players.map(p => <li key={p.id}>{p.name}</li>)}</ul>
      {you === state.hostId
        ? <button disabled={n < 2} onClick={() => socket.emit("start")}>
            {n > 4 ? "Start tournament" : "Start"}
        </button>
        : <p>Waiting for the host</p>}

      {you === state.hostId &&
        <button disabled={n < 2} onClick={() => socket.emit("startTap")}>Start Tap Rush</button>} 

      {you === state.hostId &&
        <button disabled={n < 2} onClick={() => socket.emit("startAtlas")}>Start Atlas</button>}

    </main>
  );
}