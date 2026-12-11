import { seal, unseal } from "./crypto";
import { validPacket } from "./protocol";

/** Small out-of-order window for two relays; commit only after GCM verifies. */
export class ReplayWindow {
  private highest = 0;
  private seen = new Set<number>();
  accepts(sequence: number) {
    return (
      Number.isSafeInteger(sequence) &&
      sequence > 0 &&
      sequence > this.highest - 128 &&
      !this.seen.has(sequence)
    );
  }
  commit(sequence: number) {
    if (!this.accepts(sequence)) return false;
    this.highest = Math.max(this.highest, sequence);
    this.seen.add(sequence);
    for (const n of this.seen) if (n <= this.highest - 128) this.seen.delete(n);
    return true;
  }
}
export const handshakeContext = (
  epoch: string,
  nonce: string,
  challenge?: string,
) => JSON.stringify(["dizisso-v2", epoch, nonce, challenge ?? "welcome"]);
export const welcomeContext = (topic: string, epoch: string, nonce: string) =>
  JSON.stringify(["dizisso-welcome-v2", topic, epoch, nonce]);

export class Channel {
  private sent = 0;
  private replay = new ReplayWindow();
  constructor(
    private key: CryptoKey,
    readonly epoch: string,
    private nonce: string,
  ) {}
  private context(topic: string, sequence: number) {
    return JSON.stringify([
      "dizisso-channel-v2",
      topic,
      this.epoch,
      this.nonce,
      sequence,
    ]);
  }
  async seal(topic: string, value: unknown) {
    const sequence = ++this.sent;
    if (!Number.isSafeInteger(sequence))
      throw new Error("Canal expirado. Reabra a sala.");
    return {
      epoch: this.epoch,
      sequence,
      sealed: await seal(this.key, value, this.context(topic, sequence)),
    };
  }
  async open(topic: string, packet: unknown): Promise<unknown> {
    if (
      !validPacket(packet) ||
      packet.epoch !== this.epoch ||
      !this.replay.accepts(packet.sequence)
    )
      throw new Error("Pacote fora da sessão atual");
    const value = await unseal<unknown>(
      this.key,
      packet.sealed,
      this.context(topic, packet.sequence),
    );
    if (!this.replay.commit(packet.sequence))
      throw new Error("Pacote repetido");
    return value;
  }
}
