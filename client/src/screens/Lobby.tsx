import { QRCodeSVG } from "qrcode.react";
import { socket, type State } from "../socket";

const GAMES = [
  { id: "dots", title: "Dots and Boxes" },
  { id: "tap", title: "Tap Rush" },
  { id: "atlas", title: "Atlas" },
] as const;

export default function Lobby({ state, you }: { state: State; you: string }) {
  const host = you === state.hostId;
  const game = GAMES.find(g => g.id === state.pick);

  if (!game) return (
    <main>
      <h2>{host ? "Pick a game" : "The host is picking a game"}</h2>
      {GAMES.map(g => (
        <button key={g.id} className="game" disabled={!host}
          onClick={() => socket.emit("pick", g.id)}>
          <img src={`/icons/${g.id}.png`} alt="" />{g.title}
        </button>
      ))}
      <p>Room {state.code}</p>
    </main>
  );

  return (
    <main>
      <h2>{game.title}</h2>
      <p>Room {state.code}</p>
      <QRCodeSVG value={`${location.origin}/?room=${state.code}`} marginSize={2} />
      <ul>{state.players.map(p => <li key={p.id}>{p.name}</li>)}</ul>
      {host
        ? <button disabled={state.players.length < 2} onClick={() => socket.emit("start")}>Start</button>
        : <p>Waiting for the host</p>}
    </main>
  );
}
