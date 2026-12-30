import express from "express";
import { createServer } from "node:http";
import { join } from "node:path";
import { Server, type Socket } from "socket.io";
import { createGame, play, skipTurn, isOver, publicState } from "./games/dots.js";
import { createTap, tapTile } from "./games/tap.js";
import { createAtlas, nextLetter, answer, publicAtlas } from "./games/atlas.js";
import { makeMatches, leaders, type Match } from "./tournament.js";
import { createRoom, getRoom, addPlayer, type Room } from "./rooms.js";

const app = express();
const http = createServer(app);
const io = new Server(http, {
  cors: { origin: process.env.NODE_ENV === "production" ? false : true },
});
const dist = join(import.meta.dirname, "../client/dist");

app.get("/health", (_req, res) => { res.send("ok"); });
app.use(express.static(dist));
app.use((_req, res) => res.sendFile(join(dist, "index.html")));

const isDone = (room: Room) =>
  room.matches?.length === 1 && isOver(room.matches[0].game);
const busy = (room: Room) => !!((room.tap && !room.tap.over)
  || (room.atlas && !room.atlas.over) || (room.matches && !isDone(room)));

function send(room: Room) {
  for (const p of room.players) {
    const m = room.matches?.find(m => m.game.players.includes(p.id))
      ?? room.matches?.find(m => !isOver(m.game)) ?? room.matches?.[0];
    io.to(p.id).emit("state", {
      code: room.code, hostId: room.players[0]?.id, pick: room.pick,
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
  if (room.players.length > 4 && isOver(m.game) && leaders(m.game).length > 1)
    m.game = createGame(leaders(m.game));
  const all = room.matches;
  if (!isOver(m.game)) {
    m.turnEndsAt = Date.now() + 10_000;
    m.timer = setTimeout(() => { skipTurn(m.game); startTurn(room, m); }, 10_000);
  } else if (all!.length > 1 && all!.every(x => isOver(x.game))) {
    const winners = all!.map(x => leaders(x.game)[0]);
    setTimeout(() => { if (room.matches === all) startRound(room, winners); }, 5000);
  }
  send(room);
}

function startRound(room: Room, ids: string[]) {
  room.round = (room.round ?? 0) + 1;
  room.matches = ids.length > 4 ? makeMatches(ids) : [{ game: createGame(ids) }];
  room.matches.forEach(m => startTurn(room, m));
}

function atlasRound(room: Room) {
  clearTimeout(room.atlasTimer);
  nextLetter(room.atlas!);
  if (!room.atlas!.over) room.atlasTimer = setTimeout(() => atlasRound(room), 15_000);
  send(room);
}

function clear(room: Room) {
  room.matches?.forEach(m => clearTimeout(m.timer));
  clearTimeout(room.atlasTimer);
  room.matches = room.tap = room.atlas = undefined;
  room.players = room.players.filter(p => !p.left);
}

function start(room: Room) {
  if (busy(room) || !room.pick) return;
  clear(room);
  const ids = room.players.map(p => p.id);
  if (ids.length < 2) return send(room);
  if (room.pick === "dots") {
    room.round = 0;
    startRound(room, ids);
  } else if (room.pick === "atlas") {
    room.atlas = createAtlas(ids);
    atlasRound(room);
  } else {
    const tap = room.tap = createTap(ids);
    setTimeout(() => { tap.over = true; if (room.tap === tap) send(room); }, 30_000);
    send(room);
  }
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

io.on("connection", socket => {
  const mine = () => getRoom(socket.data.code);
  const hosted = () => {
    const room = mine();
    return room?.players[0]?.id === socket.data.id ? room : undefined;
  };

  socket.on("create", (data, ack) => enter(socket, createRoom(), data, ack));
  socket.on("join", (data, ack) => enter(socket, getRoom(data?.code), data, ack));

  socket.on("pick", id => {
    const room = hosted();
    if (!room || busy(room) || !["dots", "tap", "atlas"].includes(id)) return;
    room.pick = id;
    send(room);
  });

  for (const event of ["start", "startTap", "startAtlas"])
    socket.on(event, () => { const room = hosted(); if (room) start(room); });

  socket.on("lobby", () => {
    const room = hosted();
    if (!room || busy(room)) return;
    clear(room);
    room.pick = undefined;
    send(room);
  });

  // host: go back to the game list. others: leave the room.
  socket.on("quit", ack => {
    const room = mine();
    if (typeof ack !== "function") return;
    if (!room) return ack(true);
    if (hosted() && (room.pick || room.matches || room.tap || room.atlas)) {
      clear(room);
      room.pick = undefined;
      send(room);
      return ack(false);
    }
    const me = room.players.find(p => p.id === socket.data.id);
    if (me && busy(room)) me.left = true;
    else room.players = room.players.filter(p => p !== me);
    socket.leave(socket.data.id);
    socket.data = {};
    send(room);
    ack(true);
  });

  socket.on("move", key => {
    const room = mine();
    const m = room?.matches?.find(m => m.game.players.includes(socket.data.id));
    if (room && m && play(m.game, socket.data.id, String(key))) startTurn(room, m);
  });

  socket.on("tap", tile => {
    const room = mine();
    if (room?.tap && tapTile(room.tap, socket.data.id, Number(tile))) send(room);
  });

  socket.on("answer", (text, ack) => {
    const room = mine();
    const ok = !!room?.atlas && answer(room.atlas, socket.data.id, String(text));
    if (typeof ack === "function") ack(ok);
    if (ok) atlasRound(room!);
  });
});

http.listen(Number(process.env.PORT) || 3000);
