import { io } from "socket.io-client";

export const socket = io(import.meta.env.DEV ? `http://${location.hostname}:3000` : "");

export const store = import.meta.env.DEV ? sessionStorage : localStorage;

export const token = store.getItem("token")
  ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
store.setItem("token", token);

export type State = {
  code: string; hostId: string;
  players: { id: string; name: string }[];
  game?: Game; turnEndsAt?: number;
  round?: number; done?: boolean;
  tap?: { lit: number; scores: Record<string, number>; over: boolean; msLeft: number };
  atlas?: { letter: string; round: number; over: boolean; last: string; scores: Record<string, number>; msLeft: number };
  pick?: "dots" | "tap" | "atlas";
};

export type Ack = { ok: boolean; code?: string; you?: string };

export type Game = {
  rows: number; cols: number; players: string[]; turn: number; lines: string[];
  boxes: { owner: string | null; value: number | null }[][];
  scores: Record<string, number>;
};