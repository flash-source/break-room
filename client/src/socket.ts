import { io } from "socket.io-client";

export const socket = io(import.meta.env.DEV ? `http://${location.hostname}:3000` : "");

export const token = localStorage.getItem("token")
  ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
localStorage.setItem("token", token);

export type State = {
  code: string; hostId: string;
  players: { id: string; name: string }[];
  game?: Game; turnEndsAt?: number;
};

export type Ack = { ok: boolean; code?: string; you?: string };

export type Game = {
  rows: number; cols: number; players: string[]; turn: number; lines: string[];
  boxes: { owner: string | null; value: number | null }[][];
  scores: Record<string, number>;
};