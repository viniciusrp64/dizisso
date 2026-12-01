import { removeBrandValue, WIRE_NAMESPACE, browserStorage } from "./compat";
import {
  type Recoverable,
  loadRecord,
  storeRecord,
  localKeys,
} from "./retention";
import { object, uuid } from "./protocol";
import type { GameState } from "../engine/types";
export type Auth = {
  token: string;
  playerId: string | null;
  name: string;
  role: "player" | "screen";
};
export type HostSnapshot = Recoverable & {
  version: 1;
  state: GameState;
  identity: { privateKey: JsonWebKey; publicKey: JsonWebKey };
  auth: Record<string, Auth>;
  ownerId: string | null;
};
export type Session = Recoverable & {
  code: string;
  role: "host" | "player" | "screen";
  playerId: string | null;
  token: string;
  name: string;
  clientId: string;
  hostFingerprint?: string;
};
const SESSION = "session.v1";
export const hostKey = (code: string) => `dizisso.host.v1.${code}`;
const validSession = (value: unknown): value is Session =>
  object(value) &&
  typeof value.code === "string" &&
  /^[A-HJ-NP-Z2-9]{8}$/.test(value.code) &&
  uuid(value.clientId) &&
  (value.playerId === null || uuid(value.playerId)) &&
  (value.token === "" || uuid(value.token)) &&
  typeof value.name === "string" &&
  value.name.length <= 100 &&
  ["host", "player", "screen"].includes(value.role as string) &&
  (value.hostFingerprint === undefined ||
    (typeof value.hostFingerprint === "string" &&
      /^[a-f0-9]{64}$/.test(value.hostFingerprint)));
const validHost = (value: unknown): value is HostSnapshot =>
  object(value) &&
  value.version === 1 &&
  object(value.state) &&
  typeof value.state.code === "string" &&
  /^[A-HJ-NP-Z2-9]{8}$/.test(value.state.code) &&
  Array.isArray(value.state.players) &&
  value.state.players.length <= 10 &&
  object(value.identity) &&
  object(value.identity.privateKey) &&
  object(value.identity.publicKey) &&
  object(value.auth);
export function cleanupLocalData(
  storage: Storage | null = browserStorage(),
  now = Date.now(),
) {
  if (!storage) return;
  try {
    const suffixes = new Set(
      localKeys(storage).map((key) =>
        key.startsWith("dizisso.")
          ? key.slice(8)
          : key.startsWith(`${WIRE_NAMESPACE}.`)
            ? key.slice(WIRE_NAMESPACE.length + 1)
            : "",
      ),
    );
    for (const suffix of suffixes) {
      if (suffix === SESSION) {
        const session = loadRecord(suffix, validSession, storage, now);
        if (!session) removeBrandValue(suffix, storage);
      } else if (/^host\.v1\.[A-HJ-NP-Z2-9]{8}$/.test(suffix)) {
        const host = loadRecord(suffix, validHost, storage, now);
        if (!host || host.state.code !== suffix.slice(8)) {
          removeBrandValue(suffix, storage);
          removeBrandValue(`display.${suffix.slice(8)}`, storage);
        }
      }
    }
  } catch {
    /* Storage disabled must not block the start screen. */
  }
}
export function readSession(
  storage: Storage | null = browserStorage(),
  now = Date.now(),
): Session | null {
  if (!storage) return null;
  cleanupLocalData(storage, now);
  return loadRecord(SESSION, validSession, storage, now);
}
export function saveSession(value: Session) {
  const storage = browserStorage();
  return storage ? storeRecord(SESSION, value, storage) : false;
}
export function clearSession() {
  const storage = browserStorage();
  if (storage) removeBrandValue(SESSION, storage);
}
export function saveHost(value: HostSnapshot) {
  const storage = browserStorage();
  return storage
    ? storeRecord(`host.v1.${value.state.code}`, value, storage)
    : false;
}
export function readHost(code: string): HostSnapshot | null {
  cleanupLocalData();
  const storage = browserStorage();
  if (!storage) return null;
  const host = loadRecord(`host.v1.${code}`, validHost, storage);
  return host?.state.code === code ? host : null;
}
