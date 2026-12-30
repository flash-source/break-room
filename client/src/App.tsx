import { useEffect, useState } from "react";
import { socket, token, store, type State, type Ack } from "./socket";
import Home from "./screens/Home";
import Lobby from "./screens/Lobby";
import DotsBoard from "./screens/DotsBoard";
import TapRush from "./screens/TapRush";
import Atlas from "./screens/Atlas";
import "./ui.css";

export default function App() {
  const [state, setState] = useState<State>();
  const [you, setYou] = useState("");
  const [error, setError] = useState("");
  const [intro, setIntro] = useState(true);

  function onAck(res: Ack) {
    if (!res.ok) {
      store.removeItem("room");
      setState(undefined);
      return setError("Can't join that room");
    }
    store.setItem("room", res.code!);
    setYou(res.you!);
    setError("");
  }

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 1600);
    const rejoin = () => {
      const code = store.getItem("room");
      const linked = new URLSearchParams(location.search).get("room");
      if (code && (!linked || linked === code))
        socket.emit("join", { code, token }, onAck);
    };
    socket.on("state", setState);
    socket.on("connect", rejoin);
    if (socket.connected) rejoin();
    return () => {
      clearTimeout(t);
      socket.off("state", setState);
      socket.off("connect", rejoin);
    };
  }, []);

  const screen = state?.tap ? "tap" : state?.atlas ? "atlas" : state?.game ? "dots" : "lobby";
  useEffect(() => { document.body.dataset.screen = screen; }, [screen]);

  function back() {
    const host = you === state?.hostId;
    if (screen !== "lobby" && !confirm(host ? "End this game for everyone?" : "Leave this game?")) return;
    socket.emit("quit", (left: boolean) => {
      if (!left) return;
      store.removeItem("room");
      history.replaceState(null, "", "/");
      setState(undefined);
    });
  }

  return (
    <>
      <div className={intro ? "brand intro" : "brand"}>
        <img src="/logo.png" alt="breakroom" />
        <p>Quick games for your break</p>
      </div>
      {!intro && state && <button className="back" aria-label="Back" onClick={back}>←</button>}
      {intro ? null
        : !state ? <Home onAck={onAck} error={error} />
        : state.tap ? <TapRush state={state} you={you} />
        : state.atlas ? <Atlas state={state} you={you} />
        : state.game ? <DotsBoard state={state} you={you} />
        : <Lobby state={state} you={you} />}
    </>
  );
}
