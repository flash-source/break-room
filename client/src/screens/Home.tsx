import { useState } from "react";
import { socket, token, type Ack } from "../socket";

export default function Home({ onAck, error }: { onAck: (r: Ack) => void; error: string }) {
  const linked = new URLSearchParams(location.search).get("room") ?? "";
  const [name, setName] = useState("");
  const [code, setCode] = useState(linked);
  const [joining, setJoining] = useState(!!linked);
  const named = !!name.trim();

  return (
    <main>
      <input placeholder="Your name" maxLength={16} value={name}
        onChange={e => setName(e.target.value)} />
      {joining ? <>
        <input placeholder="Room code" maxLength={4} value={code}
          onChange={e => setCode(e.target.value.toUpperCase())} />
        <button disabled={!named || code.length !== 4}
          onClick={() => socket.emit("join", { code, name, token }, onAck)}>Join room</button>
        <button onClick={() => setJoining(false)}>Create a room instead</button>
      </> : <>
        <button disabled={!named}
          onClick={() => socket.emit("create", { name, token }, onAck)}>Create a room</button>
        <button onClick={() => setJoining(true)}>Join a room</button>
      </>}
      {error && <p>{error}</p>}
    </main>
  );
}
