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
  uuid(value.token) &&
  typeof value.name === "string" &&
  value.name.length <= 100 &&
  (value.role === "host" ||
    (value.role === "player" && value.playerId !== null) ||
    (value.role === "screen" && value.playerId === null)) &&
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
export function sessionForEntry(
  saved: Session | null,
  code: string,
  screen: boolean,
): Session | null {
  // A TV nunca deve receber a sessão privada de quem joga, inclusive do host.
  return saved?.code === code && (saved.playerId === null) === screen
    ? saved
    : null;
}
export function saveSession(value: Session) {
  const storage = browserStorage();
  if (!storage || !validSession(value)) return false;
  if (value.role === "screen") {
    // Assistir nesta sala não deve substituir o lugar guardado no navegador.
    const saved = loadRecord(SESSION, validSession, storage);
    if (saved?.code === value.code && saved.role !== "screen") return true;
  }
  return storeRecord(SESSION, value, storage);
}
export function clearSession(clientId: string) {
  const storage = browserStorage();
  if (
    storage &&
    loadRecord(SESSION, validSession, storage)?.clientId === clientId
  )
    removeBrandValue(SESSION, storage);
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
