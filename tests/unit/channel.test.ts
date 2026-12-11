import { describe, expect, it } from "vitest";
import {
  Channel,
  ReplayWindow,
  handshakeContext,
  welcomeContext,
} from "../../src/network/channel";
import {
  fingerprint,
  makeIdentity,
  sharedKey,
  seal,
  unseal,
} from "../../src/network/crypto";
const id = () => crypto.randomUUID();
describe("Identidade e canal v2", () => {
  it("pin canônico permanece após restauro e ignora ordem/metadados do JWK", async () => {
    const host = await makeIdentity(),
      restored = await makeIdentity(host.saved),
      other = await makeIdentity();
    const pin = await fingerprint(host.saved.publicKey);
    expect(pin).toMatch(/^[a-f0-9]{64}$/);
    expect(await fingerprint(restored.saved.publicKey)).toBe(pin);
    expect(
      await fingerprint({ ...host.saved.publicKey, ext: false }),
    ).toBe(pin);
    expect(await fingerprint(other.saved.publicKey)).not.toBe(pin);
  });
  it("prova exige chave privada esperada e desafio novo em ambas as pontas", async () => {
    const host = await makeIdentity(),
      client = await makeIdentity(),
      third = await makeIdentity();
    const epoch = id(),
      nonce = id(),
      challenge = id(),
      topic = "test/down/client";
    const hostKey = await sharedKey(
      host.pair.privateKey,
      client.saved.publicKey,
      "ABCD2345",
      handshakeContext(epoch, nonce),
    );
    const clientKey = await sharedKey(
      client.pair.privateKey,
      host.saved.publicKey,
      "ABCD2345",
      handshakeContext(epoch, nonce),
    );
    const packet = await seal(
      hostKey,
      { challenge },
      welcomeContext(topic, epoch, nonce),
    );
    expect(
      await unseal(clientKey, packet, welcomeContext(topic, epoch, nonce)),
    ).toEqual({ challenge });
    await expect(
      unseal(clientKey, packet, welcomeContext(topic, epoch, id())),
    ).rejects.toThrow();
    const wrong = await sharedKey(
      client.pair.privateKey,
      third.saved.publicKey,
      "ABCD2345",
      handshakeContext(epoch, nonce),
    );
    await expect(
      unseal(wrong, packet, welcomeContext(topic, epoch, nonce)),
    ).rejects.toThrow();
    const sessionKey = await sharedKey(
      client.pair.privateKey,
      host.saved.publicKey,
      "ABCD2345",
      handshakeContext(epoch, nonce, challenge),
    );
    const nextKey = await sharedKey(
      client.pair.privateKey,
      host.saved.publicKey,
      "ABCD2345",
      handshakeContext(epoch, nonce, id()),
    );
    const request = await new Channel(sessionKey, epoch, nonce).seal("up", {
      kind: "ping",
    });
    await expect(
      new Channel(nextKey, epoch, nonce).open("up", request),
    ).rejects.toThrow();
  });
  it("recusa replay, alterações de sequência, tópico, época e nonce sem consumir janela", async () => {
    const identity = await makeIdentity(),
      other = await makeIdentity();
    const key = await sharedKey(
        identity.pair.privateKey,
        other.saved.publicKey,
        "test",
      ),
      epoch = id(),
      nonce = id();
    const send = new Channel(key, epoch, nonce),
      receive = new Channel(key, epoch, nonce);
    const a = await send.seal("up/client", { kind: "ping" }),
      b = await send.seal("up/client", { kind: "login" });
    await expect(
      receive.open("up/client", { ...a, sequence: 999999 }),
    ).rejects.toThrow();
    await expect(receive.open("down/client", a)).rejects.toThrow();
    await expect(
      receive.open("up/client", { ...a, epoch: id() }),
    ).rejects.toThrow();
    await expect(
      new Channel(key, epoch, id()).open("up/client", a),
    ).rejects.toThrow();
    expect(await receive.open("up/client", b)).toEqual({ kind: "login" });
    expect(await receive.open("up/client", a)).toEqual({ kind: "ping" });
    await expect(receive.open("up/client", a)).rejects.toThrow();
    await expect(receive.open("up/client", b)).rejects.toThrow();
  });
  it("janela é limitada, aceita pequeno reordenamento e rejeita sequências antigas", () => {
    const window = new ReplayWindow();
    for (let n = 1; n <= 10000; n++) expect(window.commit(n)).toBe(true);
    expect(window.commit(1)).toBe(false);
    expect(window.commit(10000)).toBe(false);
    expect(window.commit(10002)).toBe(true);
    expect(window.commit(10001)).toBe(true);
    expect(window.accepts(NaN)).toBe(false);
    expect(window.accepts(0)).toBe(false);
  });
});
