import express from "express";
import { createServer } from "node:http";
import { join } from "node:path";
import { Server, type Socket } from "socket.io";
import { createGame, play, skipTurn, isOver, publicState } from "./games/dots.js";
import { createRoom, getRoom, addPlayer, type Room } from "./rooms.js";

const app = express();
const http = createServer(app);
const io = new Server(http, { cors: { origin: process.env.NODE_ENV === "production" ? false : true } });
const dist = join(import.meta.dirname, "../client/dist");

app.get("/health", (_req, res) => { res.send("ok"); });
app.use(express.static(dist));
app.use((_req, res) => res.sendFile(join(dist, "index.html")));

const send = (room: Room) => io.to(room.code).emit("state", {
  code: room.code,
  hostId: room.players[0]?.id,
  players: room.players.map(({ id, name }) => ({ id, name })),
  game: room.game && publicState(room.game),
  turnEndsAt: room.turnEndsAt,
});

function startTurn(room: Room) {
  clearTimeout(room.timer);
  room.turnEndsAt = undefined;
  if (room.game && !isOver(room.game)) {
    room.turnEndsAt = Date.now() + 10_000;
    room.timer = setTimeout(() => {
      skipTurn(room.game!);
      startTurn(room);
    }, 10_000);
  }
  send(room);
}

function enter(socket: Socket, room: Room | undefined, data: any, ack: any) {
  if (typeof ack !== "function") return;
  const token = String(data?.token ?? "");
  const player = room && token.length >= 10
    ? addPlayer(room, token, String(data?.name ?? "")) : undefined;
  if (!room || !player) return ack({ ok: false });
  socket.data = { code: room.code, id: player.id };
  socket.join(room.code);
  ack({ ok: true, code: room.code, you: player.id });
  send(room);
}

io.on("connection", socket => {
  socket.on("create", (data, ack) => enter(socket, createRoom(), data, ack));
  socket.on("join", (data, ack) => enter(socket, getRoom(data?.code), data, ack));

  socket.on("start", () => {
    const room = getRoom(socket.data.code);
    if (!room || room.players[0]?.id !== socket.data.id) return;
    if (room.game && !isOver(room.game)) return;
    if (room.players.length < 2 || room.players.length > 4) return;
    room.game = createGame(room.players.map(p => p.id));
    startTurn(room);
  });

  socket.on("move", key => {
    const room = getRoom(socket.data.code);
    if (room?.game && play(room.game, socket.data.id, String(key))) startTurn(room);
  });
});

http.listen(Number(process.env.PORT) || 3000);