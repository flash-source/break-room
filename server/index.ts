import express from "express";
import { createServer } from "node:http";
import { join } from "node:path";
import { Server, type Socket } from "socket.io";
import { createRoom, getRoom, addPlayer, type Room } from "./rooms.js";
import { createGame, play, skipTurn, isOver, publicState } from "./games/dots.js";
import { makeMatches, leaders, type Match } from "./tournament.js";
import { createTap, tapTile } from "./games/tap.js";
import { createAtlas, nextLetter, answer, publicAtlas } from "./games/atlas.js";

const app = express();
const http = createServer(app);
const io = new Server(http, { cors: { origin: process.env.NODE_ENV === "production" ? false : true } });
const dist = join(import.meta.dirname, "../client/dist");

app.get("/health", (_req, res) => { res.send("ok"); });
app.use(express.static(dist));
app.use((_req, res) => res.sendFile(join(dist, "index.html")));

const isDone = (room: Room) =>
  room.matches?.length === 1 && isOver(room.matches[0].game);

function send(room: Room) {
  for (const p of room.players) {
    const m = room.matches?.find(m => m.game.players.includes(p.id))
      ?? room.matches?.find(m => !isOver(m.game)) ?? room.matches?.[0];
    io.to(p.id).emit("state", {
      code: room.code, hostId: room.players[0]?.id,
      players: room.players.map(({ id, name }) => ({ id, name })),
      game: m && publicState(m.game), turnEndsAt: m?.turnEndsAt,
      round: room.round, done: isDone(room),
      tap: room.tap && { ...room.tap, msLeft: room.tap.endsAt - Date.now() },
      atlas: room.atlas && publicAtlas(room.atlas),
    });
  }
}

function startTurn(room: Room, m: Match) {
  clearTimeout(m.timer);
  m.turnEndsAt = undefined;
  const tournament = room.players.length > 4;
  if (tournament && isOver(m.game) && leaders(m.game).length > 1)
    m.game = createGame(leaders(m.game));

  if (!isOver(m.game)) {
    m.turnEndsAt = Date.now() + 10_000;
    m.timer = setTimeout(() => { skipTurn(m.game); startTurn(room, m); }, 10_000);
  } else if (room.matches!.length > 1 && room.matches!.every(x => isOver(x.game))) {
    const winners = room.matches!.map(x => leaders(x.game)[0]);
    setTimeout(() => startRound(room, winners), 5000);
  }
  send(room);
}

function startRound(room: Room, ids: string[]) {
  room.round = (room.round ?? 0) + 1;
  room.matches = ids.length > 4 ? makeMatches(ids) : [{ game: createGame(ids) }];
  room.matches.forEach(m => startTurn(room, m));
}

function enter(socket: Socket, room: Room | undefined, data: any, ack: any) {
  if (typeof ack !== "function") return;
  const token = String(data?.token ?? "");
  const player = room && token.length >= 10
    ? addPlayer(room, token, String(data?.name ?? "")) : undefined;
  if (!room || !player) return ack({ ok: false });
  socket.data = { code: room.code, id: player.id };
  socket.join(player.id);
  ack({ ok: true, code: room.code, you: player.id });
  send(room);
}

function atlasRound(room: Room) {
  clearTimeout(room.atlasTimer);
  nextLetter(room.atlas!);
  if (!room.atlas!.over) room.atlasTimer = setTimeout(() => atlasRound(room), 15_000);
  send(room);
}

io.on("connection", socket => {
  socket.on("create", (data, ack) => enter(socket, createRoom(), data, ack));
  socket.on("join", (data, ack) => enter(socket, getRoom(data?.code), data, ack));

  socket.on("start", () => {
    const room = getRoom(socket.data.code);
    if (!room || room.players[0]?.id !== socket.data.id) return;
    if (room.players.length < 2 || (room.matches && !isDone(room))) return;
    if (room.tap && !room.tap.over) return;
    room.tap = undefined;
    if (room.atlas && !room.atlas.over) return;
    room.atlas = undefined;
    room.round = 0;
    startRound(room, room.players.map(p => p.id));
  });

  socket.on("move", key => {
    const room = getRoom(socket.data.code);
    const m = room?.matches?.find(m => m.game.players.includes(socket.data.id));
    if (room && m && play(m.game, socket.data.id, String(key))) startTurn(room, m);
  });

  socket.on("startTap", () => {
    const room = getRoom(socket.data.code);
    if (!room || room.players[0]?.id !== socket.data.id || room.players.length < 2) return;
    if ((room.tap && !room.tap.over) || (room.matches && !isDone(room))) return;
    room.matches = undefined;
    if (room.atlas && !room.atlas.over) return;
    room.atlas = undefined;
    const tap = room.tap = createTap(room.players.map(p => p.id));
    setTimeout(() => { tap.over = true; send(room); }, 30_000);
    send(room);
  });

  socket.on("tap", tile => {
    const room = getRoom(socket.data.code);
    if (room?.tap && tapTile(room.tap, socket.data.id, Number(tile))) send(room);
  });

  socket.on("startAtlas", () => {
    const room = getRoom(socket.data.code);
    if (!room || room.players[0]?.id !== socket.data.id || room.players.length < 2) return;
    if ((room.tap && !room.tap.over) || (room.atlas && !room.atlas.over)
      || (room.matches && !isDone(room))) return;
    room.matches = room.tap = undefined;
    room.atlas = createAtlas(room.players.map(p => p.id));
    atlasRound(room);
  });

  socket.on("answer", (text, ack) => {
    const room = getRoom(socket.data.code);
    const ok = !!room?.atlas && answer(room.atlas, socket.data.id, String(text));
    if (typeof ack === "function") ack(ok);
    if (ok) atlasRound(room!);
  });

  socket.on("lobby", () => {
    const room = getRoom(socket.data.code);
    if (!room || room.players[0]?.id !== socket.data.id) return;
    if ((room.tap && !room.tap.over) || (room.atlas && !room.atlas.over)
        || (room.matches && !isDone(room))) return;
    room.matches = room.tap = room.atlas = undefined;
    send(room);
});

});

http.listen(Number(process.env.PORT) || 3000);