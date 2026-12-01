import { readBrandValue, writeBrandValue, removeBrandValue } from "./compat";
import type { GameState } from "../engine/types";
export type Auth = {
  token: string;
  playerId: string | null;
  name: string;
  role: "player" | "screen";
};
export type HostSnapshot = {
  version: 1;
  state: GameState;
  identity: { privateKey: JsonWebKey; publicKey: JsonWebKey };
  auth: Record<string, Auth>;
  ownerId: string | null;
};
export type Session = {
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
export function readSession(): Session | null {
  try {
    const value = JSON.parse(readBrandValue(SESSION) ?? "null");
    return value?.code && value?.clientId ? value : null;
  } catch {
    return null;
  }
}
export function saveSession(value: Session) {
  writeBrandValue(SESSION, JSON.stringify(value));
}
export function clearSession() {
  removeBrandValue(SESSION);
}
export function saveHost(value: HostSnapshot) {
  writeBrandValue(`host.v1.${value.state.code}`, JSON.stringify(value));
}
export function readHost(code: string): HostSnapshot | null {
  try {
    const value = JSON.parse(readBrandValue(`host.v1.${code}`) ?? "null");
    return value?.version === 1 && value?.state?.code === code ? value : null;
  } catch {
    return null;
  }
}
