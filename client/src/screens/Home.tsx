import { useState } from "react";
import { socket, token, type Ack } from "../socket";

export default function Home({ onAck, error }: { onAck: (r: Ack) => void; error: string }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(
    new URLSearchParams(location.search).get("room") ?? "");

  return (
    <main>
      <img className="logo" src="/logo.png" alt="breakroom" />
      <input placeholder="Your name" maxLength={16} value={name}
        onChange={e => setName(e.target.value)} />
      <input placeholder="Room code" maxLength={4} value={code}
        onChange={e => setCode(e.target.value.toUpperCase())} />
      <button disabled={!name.trim() || code.length !== 4}
        onClick={() => socket.emit("join", { code, name, token }, onAck)}>Join</button>
      <button disabled={!name.trim()}
        onClick={() => socket.emit("create", { name, token }, onAck)}>Create room</button>
      <p>{error}</p>
    </main>
  );
}