/** Bounds are deliberately above normal traffic for 10 players and central screens. */
export const LIMITS = {
  payloadBytes: 100_000,
  mqttPacketBytes: 110_000,
  websocketBytes: 256_000,
  dedupeEntries: 2500,
  dedupeMs: 60_000,
  actionEntries: 2048,
  actionMs: 300_000,
  queue: 64,
  queuedPerPeer: 8,
  peers: 64,
  unauthenticatedPeers: 24,
  unauthenticatedMs: 15_000,
  peerMs: 120_000,
  outgoingPerRelay: 64,
  rateKeys: 128,
  rateTtlMs: 60_000,
} as const;

export class ExpiringMap<T> {
  private values = new Map<string, { value: T; at: number }>();
  constructor(
    readonly capacity: number,
    readonly ttl: number,
  ) {}
  set(key: string, value: T, now = Date.now()) {
    this.prune(now);
    this.values.delete(key);
    while (this.values.size >= this.capacity)
      this.values.delete(this.values.keys().next().value!);
    this.values.set(key, { value, at: now });
  }
  has(key: string, now = Date.now()) {
    return this.get(key, now) !== undefined;
  }
  get(key: string, now = Date.now()): T | undefined {
    const item = this.values.get(key);
    if (item && now - item.at >= this.ttl) {
      this.values.delete(key);
      return undefined;
    }
    return item?.value;
  }
  prune(now = Date.now()) {
    for (const [key, item] of this.values)
      if (now - item.at >= this.ttl) this.values.delete(key);
  }
  clear() {
    this.values.clear();
  }
  get size() {
    return this.values.size;
  }
}
export class RateLimit {
  private buckets = new ExpiringMap<{ tokens: number; at: number }>(
    LIMITS.rateKeys,
    LIMITS.rateTtlMs,
  );
  constructor(
    private perSecond: number,
    private burst: number,
  ) {}
  allow(key: string, now = Date.now()) {
    const old = this.buckets.get(key, now) ?? { tokens: this.burst, at: now };
    const tokens = Math.min(
      this.burst,
      old.tokens + (Math.max(0, now - old.at) * this.perSecond) / 1000,
    );
    this.buckets.set(key, { tokens: Math.max(0, tokens - 1), at: now }, now);
    return tokens >= 1;
  }
  get size() {
    return this.buckets.size;
  }
  clear() {
    this.buckets.clear();
  }
}
export class ReceiveQueue {
  private tasks: { key: string; run: () => Promise<void> }[] = [];
  private counts = new Map<string, number>();
  private running = false;
  private closed = false;
  dropped = 0;
  enqueue(key: string, run: () => Promise<void>) {
    if (
      this.closed ||
      this.size >= LIMITS.queue ||
      (this.counts.get(key) ?? 0) >= LIMITS.queuedPerPeer
    ) {
      this.dropped++;
      return false;
    }
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    this.tasks.push({ key, run });
    void this.drain();
    return true;
  }
  private async drain() {
    if (this.running) return;
    this.running = true;
    try {
      while (!this.closed && this.tasks.length) {
        const task = this.tasks.shift()!;
        try {
          await task.run();
        } catch {
          /* Invalid authenticated/untrusted packets do not escape. */
        } finally {
          const n = (this.counts.get(task.key) ?? 1) - 1;
          if (n) this.counts.set(task.key, n);
          else this.counts.delete(task.key);
        }
      }
    } finally {
      this.running = false;
    }
  }
  close() {
    this.closed = true;
    this.tasks = [];
    this.counts.clear();
  }
  get size() {
    let total = 0;
    for (const value of this.counts.values()) total += value;
    return total;
  }
}
/** Inspect MQTT lengths incrementally before mqtt.js accumulates an advertised body. */
export class MqttFrameGuard {
  private remaining = 0;
  private header = -1;
  private multiplier = 1;
  private lengthBytes = 0;
  accept(data: Uint8Array) {
    if (data.byteLength > LIMITS.websocketBytes) return false;
    let offset = 0;
    while (offset < data.length) {
      if (this.remaining) {
        const skipped = Math.min(this.remaining, data.length - offset);
        this.remaining -= skipped;
        offset += skipped;
        continue;
      }
      const byte = data[offset++];
      if (this.header < 0) {
        if (byte >> 4 < 1 || byte >> 4 > 14) return false;
        this.header = 0;
        this.multiplier = 1;
        this.lengthBytes = 0;
        continue;
      }
      this.header += (byte & 127) * this.multiplier;
      this.lengthBytes++;
      if (
        this.header + 1 + this.lengthBytes > LIMITS.mqttPacketBytes ||
        this.lengthBytes > 4
      )
        return false;
      if (byte & 128) {
        if (this.lengthBytes === 4) return false;
        this.multiplier *= 128;
      } else {
        this.remaining = this.header;
        this.header = -1;
      }
    }
    return true;
  }
}

export class PeerMap<T extends { auth: unknown; lastSeen: number }> extends Map<
  string,
  T
> {
  constructor(private clock: () => number = Date.now) {
    super();
  }
  override set(key: string, peer: T): this {
    this.prune();
    if (
      (!this.has(key) && this.size >= LIMITS.peers) ||
      (!peer.auth &&
        (!this.has(key) || this.get(key)?.auth) &&
        [...this.values()].filter((p) => !p.auth).length >=
          LIMITS.unauthenticatedPeers)
    )
      return this;
    return super.set(key, peer);
  }
  prune() {
    const now = this.clock();
    for (const [key, peer] of this)
      if (
        now - peer.lastSeen >=
        (peer.auth ? LIMITS.peerMs : LIMITS.unauthenticatedMs)
      )
        this.delete(key);
  }
}
