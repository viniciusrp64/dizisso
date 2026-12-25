import { afterEach, beforeEach, expect, it, vi } from "vitest";
const bus = vi.hoisted(() => ({
  clients: new Set<{
    topics: string[];
    receive: (topic: string, value: unknown) => void;
  }>(),
  retained: new Map<string, unknown>(),
  sent: [] as { topic: string; value: unknown }[],
  inject(topic: string, value: unknown) {
    for (const client of this.clients)
      if (
        client.topics.some((pattern) => {
          const a = pattern.split("/"),
            b = topic.split("/");
          return (
            a.length === b.length && a.every((s, i) => s === "+" || s === b[i])
          );
        })
      )
        queueMicrotask(() => client.receive(topic, value));
  },
}));
vi.mock("../../src/network/relay", () => ({
  Relay: class {
    topics: string[] = [];
    constructor(
      readonly receive: (topic: string, value: unknown) => void,
      status: (v: unknown) => void,
      connect: () => void,
    ) {
      bus.clients.add(this);
      setTimeout(() => {
        if (bus.clients.has(this)) {
          status({ connected: 2, total: 2 });
          connect();
        }
      }, 1);
    }
    subscribe(topics: string[]) {
      this.topics = topics;
      for (const [topic, value] of bus.retained)
        if (topics.includes(topic))
          queueMicrotask(() => this.receive(topic, value));
    }
    publish(topic: string, value: unknown, retain = false) {
      bus.sent.push({ topic, value });
      if (retain) bus.retained.set(topic, value);
      bus.inject(topic, value);
      return true;
    }
    close() {
      bus.clients.delete(this);
    }
  },
}));
import { Room, type RoomUpdate } from "../../src/network/room";
import { readSession } from "../../src/network/storage";
import { makeIdentity, roomCrypto, seal, uid } from "../../src/network/crypto";
const rooms: Room[] = [];
beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
    addEventListener() {},
    removeEventListener() {},
  });
  vi.stubGlobal("document", {
    addEventListener() {},
    removeEventListener() {},
  });
  vi.stubGlobal("navigator", {});
});
afterEach(() => {
  rooms.splice(0).forEach((r) => r.close());
  bus.clients.clear();
  bus.retained.clear();
  bus.sent = [];
  vi.unstubAllGlobals();
});
async function setup() {
  let hostUpdate!: RoomUpdate, phoneUpdate!: RoomUpdate;
  const host = await Room.create(
    "Organizador",
    false,
    Array.from({ length: 120 }, (_, i) => i + 1),
    (v) => (hostUpdate = v),
  );
  rooms.push(host);
  const phone = await Room.join(
    host.session.code,
    "Convidado",
    false,
    (v) => (phoneUpdate = v),
    host.session.hostFingerprint,
  );
  rooms.push(phone);
  await vi.waitFor(() => expect(phoneUpdate?.connection).toBe("connected"), {
    timeout: 5000,
  });
  return {
    host,
    phone,
    hostView: () => hostUpdate,
    phoneView: () => phoneUpdate,
  };
}
it("confirma o host do convite, recusa identidade diferente e preserva a conexão ativa", async () => {
  const { host, phone, phoneView } = await setup();
  expect(phone.session.hostFingerprint).toBe(host.session.hostFingerprint);
  const token = phone.session.token,
    player = phone.session.playerId;
  const room = await roomCrypto(host.session.code),
    other = await makeIdentity();
  const topic = `${room.topic}/info`;
  bus.inject(
    topic,
    await seal(
      room.key,
      {
        version: 2,
        epoch: uid(),
        at: Date.now(),
        publicKey: other.saved.publicKey,
      },
      topic,
    ),
  );
  await new Promise((r) => setTimeout(r, 100));
  expect(phoneView().connection).toBe("connected");
  expect(phone.session.token).toBe(token);
  expect(phone.session.playerId).toBe(player);
  let wrong!: RoomUpdate;
  const stranger = await Room.join(
    host.session.code,
    "Outra pessoa",
    false,
    (v) => (wrong = v),
    "0".repeat(64),
  );
  rooms.push(stranger);
  // Restore a genuine retained announcement; the mismatched invitation must not log in.
  bus.inject(topic, bus.retained.get(topic));
  await vi.waitFor(() => expect(wrong?.message).toContain("identidade"));
  expect(stranger.session.token).toBe("");
  expect(wrong.view).toBeNull();
});
it("não reaplica pacotes nem aceita contador adulterado, e continua recebendo ações legítimas", async () => {
  const { hostView, phone } = await setup();
  phone.send({ type: "choose-color", color: 4 });
  await vi.waitFor(() =>
    expect(
      hostView().view?.players.find((p) => p.id === phone.session.playerId)
        ?.color,
    ).toBe(4),
  );
  const request = bus.sent.filter((p) => p.topic.includes("/up/")).at(-1)!;
  const revision = hostView().view!.revision;
  bus.inject(request.topic, request.value);
  bus.inject(request.topic, { ...(request.value as object), sequence: 999999 });
  await new Promise((r) => setTimeout(r, 100));
  expect(hostView().view!.revision).toBe(revision);
  phone.send({ type: "choose-color", color: 5 });
  await vi.waitFor(() =>
    expect(
      hostView().view?.players.find((p) => p.id === phone.session.playerId)
        ?.color,
    ).toBe(5),
  );
});
it("guarda o lugar na saída e aceita a volta antes do próximo ping", async () => {
  const { hostView, phone } = await setup();
  const before = hostView().view!.players;
  await phone.leave();
  await vi.waitFor(() =>
    expect(hostView().view!.players).toEqual(
      before.map((p) =>
        p.id === phone.session.playerId ? { ...p, connected: false } : p,
      ),
    ),
  );
  let update!: RoomUpdate;
  const back = await Room.resume({ ...phone.session }, (v) => (update = v));
  rooms.push(back);
  await vi.waitFor(() => expect(update?.connection).toBe("connected"));
  expect(update.view?.me?.id).toBe(phone.session.playerId);
  expect(hostView().view!.players).toEqual(before);
});
it("retoma os dois aparelhos com a mesma identidade e recusa token de outro lugar", async () => {
  const { host, phone } = await setup();
  const session = { ...phone.session },
    hostSession = { ...host.session };
  phone.close();
  host.close();
  const restoredHost = await Room.resume(hostSession, () => {});
  rooms.push(restoredHost);
  let update!: RoomUpdate;
  const restored = await Room.resume(session, (v) => (update = v));
  rooms.push(restored);
  await vi.waitFor(() => expect(update?.connection).toBe("connected"), {
    timeout: 5000,
  });
  expect(restored.session.playerId).toBe(session.playerId);
  expect(restored.session.token).toBe(session.token);
  expect(update.view?.players).toHaveLength(2);
  restored.close();
  let denied!: RoomUpdate;
  const wrong = await Room.resume(
    { ...session, token: uid() },
    (v) => (denied = v),
  );
  rooms.push(wrong);
  await vi.waitFor(() => expect(denied?.connection).toBe("error"), {
    timeout: 5000,
  });
  expect(denied.view).toBeNull();
  expect(denied.message).toContain("lugar já está em uso");
  expect(readSession()?.token).toBe(session.token);
});
