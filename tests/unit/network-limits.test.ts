import { describe, expect, it } from "vitest";
import {
  ExpiringMap,
  LIMITS,
  MqttFrameGuard,
  RateLimit,
  ReceiveQueue,
  PeerMap,
} from "../../src/network/limits";
import {
  validAction,
  validHello,
  validNotice,
  validPacket,
  validReply,
  validRequest,
  validSealed,
  validView,
} from "../../src/network/protocol";
import { createGame, addPlayer, act, project } from "../../src/engine/game";
import { makeIdentity, roomCrypto, seal } from "../../src/network/crypto";
const id = () => crypto.randomUUID();
describe("Limites de rede", () => {
  it("mantém capacidade mesmo com IDs sempre novos e expira entradas", () => {
    const map = new ExpiringMap<number>(8, 100);
    for (let i = 0; i < 10000; i++) map.set(String(i), i, 0);
    expect(map.size).toBe(8);
    expect(map.has("0", 0)).toBe(false);
    expect(map.get("9999", 99)).toBe(9999);
    map.prune(100);
    expect(map.size).toBe(0);
  });
  it("limita rajada, recupera depois e limita quantidade de chaves", () => {
    const rate = new RateLimit(10, 5);
    for (let i = 0; i < 5; i++) expect(rate.allow("a", 0)).toBe(true);
    expect(rate.allow("a", 0)).toBe(false);
    expect(rate.allow("a", 1000)).toBe(true);
    for (let i = 0; i < 10000; i++) rate.allow(String(i), 1000);
    expect(rate.size).toBe(LIMITS.rateKeys);
  });
  it("não cresce a fila por remetente nem globalmente e fecha descartando pendentes", async () => {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => (release = resolve)),
      q = new ReceiveQueue();
    let executed = 0;
    for (let i = 0; i < 1000; i++)
      q.enqueue("a", async () => {
        await wait;
        executed++;
      });
    expect(q.size).toBe(LIMITS.queuedPerPeer);
    for (let i = 0; i < 1000; i++)
      q.enqueue(String(i), async () => {
        executed++;
      });
    expect(q.size).toBe(LIMITS.queue);
    expect(q.dropped).toBeGreaterThan(0);
    q.close();
    release();
    await wait;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(q.size).toBe(0);
    expect(executed).toBe(1);
  });
  it("aceita controle MQTT fragmentado e múltiplos pacotes; rejeita corpo anunciado gigante", () => {
    const g = new MqttFrameGuard();
    expect(g.accept(new Uint8Array([0x30, 3, 1]))).toBe(true);
    expect(g.accept(new Uint8Array([2, 3, 0xd0, 0]))).toBe(true);
    expect(
      new MqttFrameGuard().accept(
        new Uint8Array([0x30, 0xff, 0xff, 0xff, 0x7f]),
      ),
    ).toBe(false);
    const fragmented = new MqttFrameGuard();
    expect(fragmented.accept(new Uint8Array([0x30, 0xff]))).toBe(true);
    expect(fragmented.accept(new Uint8Array([0xff, 0xff, 0x7f]))).toBe(false);
    expect(
      new MqttFrameGuard().accept(new Uint8Array(LIMITS.websocketBytes + 1)),
    ).toBe(false);
  });
});
describe("Validação runtime antes da aplicação", () => {
  it("rejeita valores sem forma, ações e campos inválidos", () => {
    for (const value of [
      null,
      [],
      false,
      "x",
      {},
      {
        kind: "action",
        id: id(),
        round: 1,
        phase: "clue",
        action: { type: "submit", cardIds: Array(2000).fill(1) },
      },
    ])
      expect(validRequest(value)).toBe(false);
    expect(
      validRequest({
        kind: "action",
        id: id(),
        round: 1,
        phase: { toString: null },
        action: { type: "vote", slot: 1 },
      }),
    ).toBe(false);
    expect(validAction({ type: "vote", slot: 999 })).toBe(false);
    expect(
      validAction({ type: "clue", cardId: 1, clue: "x".repeat(10000) }),
    ).toBe(false);
    expect(
      validRequest({ kind: "login", token: "", role: "screen", name: "TV" }),
    ).toBe(true);
    expect(
      validRequest({
        kind: "action",
        id: id(),
        round: 1,
        phase: "lobby",
        action: { type: "choose-color", color: 10 },
      }),
    ).toBe(true);
  });
  it("valida codificação/tamanho antes de decodificar/decriptar", async () => {
    const room = await roomCrypto("ABCD2345"),
      packet = await seal(room.key, { ok: true }, room.topic);
    expect(validSealed(packet)).toBe(true);
    expect(validPacket({ epoch: id(), sequence: 1, sealed: packet })).toBe(
      true,
    );
    for (const value of [
      null,
      { iv: "", body: "" },
      { iv: "A".repeat(16), body: "A".repeat(96004) },
      { iv: "A".repeat(16), body: "!".repeat(24) },
    ])
      expect(validSealed(value)).toBe(false);
  });
  it("não aceita chave privada ou coordenadas arbitrárias na negociação", async () => {
    const keys = await makeIdentity();
    const hello = {
      kind: "hello",
      id: id(),
      epoch: id(),
      nonce: id(),
      publicKey: keys.saved.publicKey,
    };
    expect(validHello(hello)).toBe(true);
    expect(validHello({ ...hello, publicKey: keys.saved.privateKey })).toBe(
      false,
    );
    expect(
      validHello({
        ...hello,
        publicKey: { kty: "EC", crv: "P-256", x: "x".repeat(10000), y: "y" },
      }),
    ).toBe(false);
    expect(
      validNotice({
        version: 2,
        epoch: id(),
        at: Date.now(),
        publicKey: keys.saved.publicKey,
      }),
    ).toBe(true);
  });
  it("aceita projeções reais do início à revelação e limita estruturas recebidas", () => {
    const cards = Array.from({ length: 120 }, (_, i) => i + 1);
    let s = createGame("ABCD2345", cards);
    const players = [id(), id(), id()];
    for (const [index, player] of players.entries())
      s = addPlayer(s, player, `Jogador ${index + 1}`);
    const actor = { playerId: players[0], isOwner: true };
    const check = () => {
      const view = project(s, { playerId: players[1], isOwner: false });
      expect(validView(view)).toBe(true);
      expect(
        validReply({ kind: "view", view, playerId: players[1], token: id() }),
      ).toBe(true);
      return view;
    };
    check();
    s = act(s, actor, { type: "start" }, Date.now(), () => 0);
    check();
    s = act(s, actor, {
      type: "clue",
      cardId: s.players[0].hand[0],
      clue: "Teste",
    });
    check();
    for (const player of s.players.slice(1))
      s = act(
        s,
        { playerId: player.id, isOwner: false },
        { type: "submit", cardIds: player.hand.slice(0, 2) },
      );
    const view = check();
    expect(
      validView({ ...view, players: Array(1000).fill(view.players[0]) }),
    ).toBe(false);
    expect(
      validView({ ...view, me: { ...view.me, hand: Array(10000).fill(1) } }),
    ).toBe(false);
    const correct = s.table.find((c) => c.ownerId === players[0])!.slot;
    for (const player of players.slice(1))
      s = act(
        s,
        { playerId: player, isOwner: false },
        { type: "vote", slot: correct },
      );
    check();
  });
});

it("aceita a confirmação final de remoção sem uma mão privada", () => {
  const cards = Array.from({ length: 120 }, (_, i) => i + 1),
    player = crypto.randomUUID();
  let state = createGame("ABCD2345", cards);
  state = addPlayer(state, player, "Jogador");
  state = act(
    state,
    { playerId: null, isOwner: true },
    { type: "remove", playerId: player },
  );
  const view = project(state, { playerId: player, isOwner: false });
  expect(view.me).toBeNull();
  expect(
    validReply({
      kind: "view",
      view,
      playerId: player,
      token: crypto.randomUUID(),
    }),
  ).toBe(true);
});

it("limita peers e negociações preliminares e permite retomar após expiração", () => {
  let now = 0;
  const peers = new PeerMap<{ auth: object | null; lastSeen: number }>(
    () => now,
  );
  for (let i = 0; i < 1000; i++)
    peers.set(String(i), { auth: null, lastSeen: now });
  expect(peers.size).toBe(LIMITS.unauthenticatedPeers);
  peers.set("authenticated", { auth: {}, lastSeen: now });
  peers.set("authenticated", { auth: null, lastSeen: now });
  expect([...peers.values()].filter((p) => !p.auth)).toHaveLength(
    LIMITS.unauthenticatedPeers,
  );
  expect(peers.get("authenticated")?.auth).not.toBeNull();
  now = LIMITS.unauthenticatedMs;
  peers.prune();
  expect(peers.size).toBe(1);
  peers.delete("authenticated");
  expect(peers.size).toBe(0);
  for (let i = 0; i < 1000; i++)
    peers.set(String(i), { auth: {}, lastSeen: now });
  expect(peers.size).toBe(LIMITS.peers);
  now += LIMITS.peerMs;
  peers.prune();
  expect(peers.size).toBe(0);
  peers.set("retomada", { auth: {}, lastSeen: now });
  expect(peers.size).toBe(1);
});
