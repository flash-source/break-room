import { useEffect, useState } from "react";
import { socket, token, type State, type Ack } from "./socket";
import Home from "./screens/Home";
import Lobby from "./screens/Lobby";
import { store } from "./socket";

export default function App() {
  const [state, setState] = useState<State>();
  const [you, setYou] = useState("");
  const [error, setError] = useState("");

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
      socket.off("state", setState);
      socket.off("connect", rejoin);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.screen =
    state?.tap ? "tap" : state?.atlas ? "atlas" : state?.game ? "dots" : "lobby";
  }, [state]);

  if (!state) return <Home onAck={onAck} error={error} />;
  return <Lobby state={state} you={you} />;
}