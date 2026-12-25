import type { Action, View } from "../engine/types";
import { COLORS } from "../engine/types";
import type { Sealed } from "./crypto";
export type Envelope = {
  kind: "hello";
  id: string;
  publicKey: JsonWebKey;
  epoch: string;
  nonce: string;
};
export type Welcome = {
  kind: "welcome";
  epoch: string;
  nonce: string;
  sealed: Sealed;
};
export type Notice = {
  publicKey: JsonWebKey;
  epoch: string;
  at: number;
  version: 2;
};
export type Request =
  | { kind: "login"; token: string; role: "player" | "screen"; name: string }
  | {
      kind: "action";
      action: Action;
      id: string;
      round: number;
      phase: View["phase"];
    }
  | { kind: "ping" }
  | { kind: "away" };
export type Reply =
  | {
      kind: "view";
      view: View;
      ack?: string;
      playerId: string | null;
      token: string;
    }
  | { kind: "error"; message: string; ack?: string };
export const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
export const uuid = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
const str = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.length <= max;
const list = (
  v: unknown,
  max: number,
  test: (item: unknown) => boolean,
): v is unknown[] => Array.isArray(v) && v.length <= max && v.every(test);
const phase = (v: unknown) =>
  typeof v === "string" &&
  ["lobby", "clue", "submit", "vote", "reveal", "finished"].includes(v);
const card = (v: unknown) => int(v, 1, 120);
const slot = (v: unknown) => int(v, 1, 10);
const ids = (v: unknown, max = 10) => list(v, max, uuid);
const reason = (v: unknown) =>
  typeof v === "string" &&
  ["clue", "guess", "all-or-none", "decoy"].includes(v);
export function validPublicKey(v: unknown): v is JsonWebKey {
  return (
    object(v) &&
    Object.keys(v).length <= 10 &&
    Object.keys(v).every((key) =>
      ["kty", "crv", "x", "y", "ext", "key_ops", "alg", "use", "kid"].includes(
        key,
      ),
    ) &&
    (v.key_ops === undefined || list(v.key_ops, 2, (item) => str(item, 20))) &&
    (v.ext === undefined || typeof v.ext === "boolean") &&
    !("d" in v) &&
    v.kty === "EC" &&
    v.crv === "P-256" &&
    typeof v.x === "string" &&
    /^[\w-]{43}$/.test(v.x) &&
    typeof v.y === "string" &&
    /^[\w-]{43}$/.test(v.y)
  );
}
export function validSealed(v: unknown): v is Sealed {
  return (
    object(v) &&
    typeof v.iv === "string" &&
    /^[A-Za-z0-9+/]{16}$/.test(v.iv) &&
    typeof v.body === "string" &&
    v.body.length >= 24 &&
    v.body.length <= 96000 &&
    v.body.length % 4 === 0 &&
    /^[A-Za-z0-9+/]*={0,2}$/.test(v.body)
  );
}
export function validPacket(
  v: unknown,
): v is { epoch: string; sequence: number; sealed: Sealed } {
  return (
    object(v) && uuid(v.epoch) && int(v.sequence, 1) && validSealed(v.sealed)
  );
}
export function validWelcome(v: unknown): v is Welcome {
  return (
    object(v) &&
    v.kind === "welcome" &&
    uuid(v.epoch) &&
    uuid(v.nonce) &&
    validSealed(v.sealed)
  );
}
export function validHello(v: unknown): v is Envelope {
  return (
    object(v) &&
    v.kind === "hello" &&
    uuid(v.id) &&
    uuid(v.epoch) &&
    uuid(v.nonce) &&
    validPublicKey(v.publicKey)
  );
}
export function validNotice(v: unknown): v is Notice {
  return (
    object(v) &&
    v.version === 2 &&
    uuid(v.epoch) &&
    int(v.at) &&
    validPublicKey(v.publicKey)
  );
}
export function validAction(v: unknown): v is Action {
  if (!object(v)) return false;
  switch (v.type) {
    case "start":
    case "next":
    case "rematch":
    case "skip-round":
      return true;
    case "choose-color":
      return int(v.color, 0, COLORS.length - 1);
    case "clue":
      return card(v.cardId) && str(v.clue, 120) && v.clue.trim().length > 0;
    case "submit":
      return (
        list(v.cardIds, 2, card) &&
        v.cardIds.length >= 1 &&
        new Set(v.cardIds).size === v.cardIds.length
      );
    case "vote":
      return slot(v.slot);
    case "remove":
    case "assist":
      return uuid(v.playerId);
    default:
      return false;
  }
}
export function validRequest(v: unknown): v is Request {
  if (!object(v)) return false;
  if (v.kind === "ping" || v.kind === "away") return true;
  if (v.kind === "login")
    return (
      (v.token === "" || uuid(v.token)) &&
      (v.role === "player" || v.role === "screen") &&
      str(v.name, 100)
    );
  return (
    v.kind === "action" &&
    uuid(v.id) &&
    int(v.round) &&
    phase(v.phase) &&
    validAction(v.action)
  );
}
const scoreMap = (v: unknown) =>
  object(v) &&
  Object.keys(v).length <= 10 &&
  Object.entries(v).every(([id, n]) => uuid(id) && int(n, 0, 1_000_000));
function result(v: unknown): boolean {
  return (
    v === null ||
    (object(v) &&
      slot(v.correctSlot) &&
      card(v.correctCardId) &&
      ids(v.correctVoters, 9) &&
      typeof v.outcome === "string" &&
      ["balanced", "all", "none"].includes(v.outcome) &&
      ids(v.winners) &&
      scoreMap(v.before) &&
      int(v.startsAt) &&
      int(v.spotlightUntil) &&
      int(v.endsAt) &&
      v.startsAt <= v.spotlightUntil &&
      v.spotlightUntil <= v.endsAt &&
      list(
        v.awards,
        30,
        (a) =>
          object(a) &&
          uuid(a.playerId) &&
          int(a.points, 1, 10) &&
          reason(a.reason),
      ) &&
      list(
        v.movements,
        20,
        (m) =>
          object(m) &&
          ids(m.playerIds) &&
          int(m.points, 1, 10) &&
          reason(m.reason) &&
          scoreMap(m.from) &&
          scoreMap(m.to) &&
          int(m.startsAt) &&
          int(m.duration, 1, 60000),
      ))
  );
}
export function validView(v: unknown): v is View {
  if (
    !object(v) ||
    v.version !== 1 ||
    !str(v.code, 8) ||
    !/^[A-HJ-NP-Z2-9]{8}$/.test(v.code) ||
    !int(v.revision) ||
    !phase(v.phase) ||
    !int(v.round) ||
    !str(v.clue, 120) ||
    !int(v.target, 1, 1_000_000) ||
    !int(v.serverTime) ||
    !int(v.deckCount, 0, 120) ||
    !int(v.discardCount, 0, 120) ||
    typeof v.isOwner !== "boolean" ||
    !int(v.selectionCount, 1, 2) ||
    !(v.narratorId === null || uuid(v.narratorId))
  )
    return false;
  if (
    !list(
      v.players,
      10,
      (p) =>
        object(p) &&
        uuid(p.id) &&
        str(p.name, 22) &&
        int(p.color, 0, COLORS.length - 1) &&
        int(p.score, 0, 1_000_000) &&
        int(p.cardCount, 0, 7) &&
        typeof p.connected === "boolean" &&
        typeof p.submitted === "boolean" &&
        typeof p.voted === "boolean",
    )
  )
    return false;
  if (
    !list(
      v.table,
      10,
      (c) =>
        object(c) &&
        slot(c.slot) &&
        card(c.cardId) &&
        (c.ownerId === undefined || uuid(c.ownerId)) &&
        (c.votes === undefined || ids(c.votes, 9)),
    )
  )
    return false;
  if (
    v.me !== null &&
    !(
      object(v.me) &&
      uuid(v.me.id) &&
      list(v.me.hand, 7, card) &&
      list(v.me.ownSlots, 2, slot) &&
      (v.me.vote === null || slot(v.me.vote)) &&
      list(v.me.submitted, 2, card)
    )
  )
    return false;
  return (
    (v.notice === undefined || str(v.notice, 256)) &&
    (v.endedEarly === undefined || typeof v.endedEarly === "boolean") &&
    result(v.result)
  );
}
export function validReply(v: unknown): v is Reply {
  if (!object(v) || (v.ack !== undefined && !uuid(v.ack))) return false;
  if (v.kind === "error") return str(v.message, 256);
  return (
    v.kind === "view" &&
    uuid(v.token) &&
    (v.playerId === null || uuid(v.playerId)) &&
    validView(v.view) &&
    v.view.isOwner === false &&
    (v.playerId === (v.view.me?.id ?? null) ||
      (v.view.me === null && !v.view.players.some((p) => p.id === v.playerId)))
  );
}
