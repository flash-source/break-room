import { randomInt, randomUUID } from "node:crypto";
import type { Match } from "./tournament.js";
import type { Tap } from "./games/tap.js";
import type { Atlas } from "./games/atlas.js";

export type Player = { id: string; token: string; name: string; left?: boolean };
export type Room = {
  code: string; players: Player[]; pick?: "dots" | "tap" | "atlas";
  matches?: Match[]; round?: number; tap?: Tap;
  atlas?: Atlas; atlasTimer?: NodeJS.Timeout;
};

const rooms = new Map<string, Room>();
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export const getRoom = (code: unknown) => rooms.get(String(code).toUpperCase());

export function createRoom(): Room {
  let code: string;
  do code = Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join("");
  while (rooms.has(code));
  const room: Room = { code, players: [] };
  rooms.set(code, room);
  return room;
}

export function addPlayer(room: Room, token: string, name: string) {
  let p = room.players.find(x => x.token === token);
  if (p) p.left = false;
  else if (!room.matches && !room.tap && !room.atlas && room.players.length < 32) {
    p = { id: randomUUID(), token, name: name.trim().slice(0, 16) || "Player" };
    room.players.push(p);
  }
  return p;
}