import { afterEach, expect, it, vi } from "vitest";
import {
  eraseLocalData,
  expired,
  loadRecord,
  RETENTION,
  storeRecord,
} from "../../src/network/retention";
import {
  cleanupLocalData,
  clearSession,
  readSession,
  saveSession,
  sessionForEntry,
  type Session,
} from "../../src/network/storage";
import { migrateBrandStorage, readBrandValue } from "../../src/network/compat";
const day = 86400_000;
function memory(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (i) => [...values.keys()][i] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  };
}
const session = (): Session => ({
  code: "ABCD2345",
  clientId: crypto.randomUUID(),
  playerId: crypto.randomUUID(),
  token: crypto.randomUUID(),
  name: "Ensaio",
  role: "player",
});
afterEach(() => vi.unstubAllGlobals());
it("só retoma uma sessão confirmada da mesma sala e no modo solicitado", () => {
  const storage = memory();
  vi.stubGlobal("window", { localStorage: storage });
  const player = session();
  const host = { ...player, role: "host" as const };
  const tv = { ...session(), role: "screen" as const, playerId: null };
  expect(sessionForEntry(null, player.code, false)).toBeNull();
  expect(sessionForEntry(player, "EFGH6789", false)).toBeNull();
  expect(sessionForEntry(tv, tv.code, false)).toBeNull();
  expect(sessionForEntry(tv, tv.code, true)).toBe(tv);
  for (const saved of [player, host]) {
    expect(saveSession(saved)).toBe(true);
    expect(sessionForEntry(saved, saved.code, false)).toBe(saved);
    expect(sessionForEntry(saved, saved.code, true)).toBeNull();
    expect(saveSession({ ...player, token: "", playerId: null })).toBe(false);
    expect(saveSession(tv)).toBe(true);
    clearSession(tv.clientId);
    expect(readSession()).toEqual(saved);
  }
  clearSession(host.clientId);
  expect(readSession()).toBeNull();
});
it("descarta uma tentativa de entrada antiga que não chegou a obter um token", () => {
  const s = memory();
  s.setItem(
    "dizisso.session.v1",
    JSON.stringify({ ...session(), token: "", playerId: null }),
  );
  expect(readSession(s)).toBeNull();
  expect(s.length).toBe(0);
});
it("retoma antes de 7 dias; só uso efetivo renova inatividade e leitura não prolonga prazo", () => {
  const s = memory(),
    value = session();
  expect(storeRecord("session.v1", value, s, 0)).toBe(true);
  expect(readSession(s, 6 * day)?.playerId).toBe(value.playerId);
  expect(readSession(s, 6.9 * day)?.retention?.lastUsedAt).toBe(0);
  expect(readSession(s, 7 * day)).toBeNull();
  expect(s.getItem("dizisso.session.v1")).toBeNull();
});
it("preserva uso ativo até o limite absoluto, sem recriar registro expirado", () => {
  const s = memory(),
    value = session();
  for (const n of [0, 6, 12, 18, 24, 29])
    expect(storeRecord("session.v1", value, s, n * day)).toBe(true);
  expect(readSession(s, 29.9 * day)?.retention?.createdAt).toBe(0);
  expect(storeRecord("session.v1", value, s, 30 * day)).toBe(false);
  expect(readSession(s, 30 * day)).toBeNull();
});
it("migra legado uma vez, alinha prazo das cópias e não ressuscita após expiração", () => {
  const s = memory(),
    value = session();
  s.setItem("entrelinhas.session.v1", JSON.stringify(value));
  migrateBrandStorage(s);
  expect(readSession(s, day)?.retention).toEqual({
    createdAt: day,
    lastUsedAt: day,
  });
  expect(JSON.parse(s.getItem("entrelinhas.session.v1")!).retention).toEqual({
    createdAt: day,
    lastUsedAt: day,
  });
  expect(readSession(s, 8 * day)).toBeNull();
  s.removeItem("dizisso.migrated.v1");
  migrateBrandStorage(s);
  expect(readSession(s, 8 * day)).toBeNull();
  expect(s.getItem("entrelinhas.session.v1")).toBeNull();
});
it("limpa snapshots e chaves expirados das duas marcas, preservando salas ativas e outros projetos", () => {
  const s = memory();
  const snapshot = {
    version: 1,
    state: { code: "ABCD2345", players: [] },
    identity: { privateKey: { d: "test-fixture" }, publicKey: {} },
    auth: {},
    ownerId: null,
    retention: { createdAt: 0, lastUsedAt: 0 },
  };
  s.setItem("dizisso.host.v1.ABCD2345", JSON.stringify(snapshot));
  s.setItem("entrelinhas.host.v1.ABCD2345", JSON.stringify(snapshot));
  s.setItem("dizisso.display.ABCD2345", "screen");
  s.setItem("outro.projeto", "preservar");
  s.setItem(
    "dizisso.host.v1.EFGH6789",
    JSON.stringify({
      ...snapshot,
      state: { code: "EFGH6789", players: [] },
      retention: { createdAt: 6 * day, lastUsedAt: 6 * day },
    }),
  );
  cleanupLocalData(s, 7 * day);
  expect(s.getItem("dizisso.host.v1.ABCD2345")).toBeNull();
  expect(s.getItem("entrelinhas.host.v1.ABCD2345")).toBeNull();
  expect(s.getItem("dizisso.display.ABCD2345")).toBeNull();
  expect(s.getItem("dizisso.host.v1.EFGH6789")).not.toBeNull();
  expect(s.getItem("outro.projeto")).toBe("preservar");
});
it("apaga dados e preferências das duas marcas sem tocar dados de outra aplicação", () => {
  const s = memory();
  for (const key of [
    "dizisso.session.v1",
    "entrelinhas.host.v1.ABCD2345",
    "dizisso.sound",
    "entrelinhas.display.ABCD2345",
    "outro.sessao",
  ])
    s.setItem(key, "fixture");
  expect(eraseLocalData(s)).toBe(true);
  expect(s.length).toBe(1);
  expect(s.getItem("outro.sessao")).toBe("fixture");
});
it("funciona com migração incompleta sob quota, usando o slot legado existente", () => {
  const s = memory(),
    value = session(),
    put = s.setItem;
  put("entrelinhas.session.v1", JSON.stringify(value));
  s.setItem = (key, text) => {
    if (s.getItem(key) === null)
      throw new DOMException("quota", "QuotaExceededError");
    put(key, text);
  };
  migrateBrandStorage(s);
  expect(readSession(s, day)?.clientId).toBe(value.clientId);
  expect(s.getItem("dizisso.session.v1")).toBeNull();
  expect(readSession(s, 8 * day)).toBeNull();
  expect(s.getItem("entrelinhas.session.v1")).toBeNull();
});
it("não bloqueia início com armazenamento indisponível e informa falha ao apagar", () => {
  vi.stubGlobal("window", {
    get localStorage() {
      throw new DOMException("blocked", "SecurityError");
    },
  });
  expect(readSession()).toBeNull();
  expect(readBrandValue("sound")).toBeNull();
  expect(eraseLocalData()).toBe(false);
});
it("descarta metadados malformados/futuros e JSON inválido", () => {
  expect(expired({ retention: { createdAt: 0, lastUsedAt: NaN } }, 1)).toBe(
    true,
  );
  expect(expired({ retention: { createdAt: day, lastUsedAt: day } }, 0)).toBe(
    true,
  );
  expect(RETENTION.absoluteMs).toBe(30 * day);
  const s = memory();
  s.setItem("dizisso.session.v1", "{bad-json");
  expect(readSession(s, 1)).toBeNull();
  expect(s.length).toBe(0);
  const guard = (
    v: unknown,
  ): v is { retention?: { createdAt: number; lastUsedAt: number } } =>
    !!v && typeof v === "object";
  expect(loadRecord("missing", guard, s, 0)).toBeNull();
});
