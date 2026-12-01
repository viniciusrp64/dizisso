import mqtt, { type MqttClient } from "mqtt";
import { uid } from "./crypto";
import { LIMITS, ExpiringMap, RateLimit, MqttFrameGuard } from "./limits";
import { object, uuid } from "./protocol";

// Saída TLS: não negocia ICE, não publica portas e funciona entre clientes isolados no Wi-Fi.
// O relay só transporta ciphertext; nenhuma mão/voto é publicado em texto aberto.
export const DEFAULT_RELAYS = (
  import.meta.env.VITE_RELAY_URLS as string | undefined
)
  ?.split(",")
  .filter((value) => value.startsWith("wss://")) ?? [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://test.mosquitto.org:8081/mqtt",
];
export type RelayStatus = { connected: number; total: number };
export function relayUrls(): string[] {
  // Override exclusivo de localhost para ensaios isolados. Nunca aceitar URL arbitrária em convite público.
  if (["localhost", "127.0.0.1"].includes(location.hostname)) {
    const test = new URLSearchParams(location.search).get("relay");
    if (test) {
      const urls = test
        .split(",")
        .filter((value) =>
          /^ws:\/\/(127\.0\.0\.1|localhost):\d+\/mqtt$/.test(value),
        );
      if (urls.length) return urls.slice(0, 2);
    }
  }
  return DEFAULT_RELAYS;
}
export class Relay {
  private clients: MqttClient[] = [];
  private subscriptions = new Set<string>();
  private seen = new ExpiringMap<boolean>(
    LIMITS.dedupeEntries,
    LIMITS.dedupeMs,
  );
  private inbound = new RateLimit(300, 600);
  private topics = new RateLimit(60, 120);
  private dropped = 0;
  private closed = false;
  constructor(
    private onMessage: (topic: string, value: unknown) => void,
    private onStatus: (status: RelayStatus) => void,
    private onConnect: () => void,
    urls = relayUrls(),
  ) {
    this.clients = [...new Set(urls)].slice(0, 2).map((url) => {
      const client = mqtt.connect(url, {
        clientId: `dz${uid().replaceAll("-", "").slice(0, 20)}`,
        clean: true,
        protocolVersion: 4,
        connectTimeout: 20000,
        reconnectPeriod: 3000,
        keepalive: 25,
        resubscribe: false,
        queueQoSZero: false,
        forceNativeWebSocket: true,
        createWebsocket: (address, protocols) => {
          const socket = new WebSocket(address, protocols);
          socket.binaryType = "arraybuffer";
          const guard = new MqttFrameGuard();
          socket.addEventListener("message", (event) => {
            if (
              !(event.data instanceof ArrayBuffer) ||
              !guard.accept(new Uint8Array(event.data))
            ) {
              event.stopImmediatePropagation();
              socket.close(1009, "Packet limit");
              this.dropped++;
            }
          });
          return socket;
        },
      });
      const status = () => {
        if (!this.closed)
          this.onStatus({
            connected: this.clients.filter((c) => c.connected).length,
            total: this.clients.length,
          });
      };
      client.on("connect", () => {
        if (this.closed) return;
        const topics = [...this.subscriptions];
        if (topics.length)
          client.subscribe(topics, { qos: 1 }, (err) => {
            if (!err) {
              status();
              this.onConnect();
            }
          });
        else {
          status();
          this.onConnect();
        }
      });
      client.on("offline", status);
      client.on("close", status);
      client.on("error", () => status());
      client.on("message", (topic, payload) => {
        if (this.closed) return;
        if (
          payload.length > LIMITS.payloadBytes ||
          topic.length > 256 ||
          !this.inbound.allow("room") ||
          !this.topics.allow(topic) ||
          !this.matchesSubscription(topic)
        ) {
          this.dropped++;
          return;
        }
        try {
          const packet: unknown = JSON.parse(payload.toString());
          if (!object(packet) || !uuid(packet.id) || !("value" in packet))
            return;
          if (this.seen.has(packet.id)) return;
          this.seen.set(packet.id, true);
          this.onMessage(topic, packet.value);
        } catch {
          /* Tráfego inválido nunca entra no protocolo. */
        }
      });
      return client;
    });
  }
  private matchesSubscription(topic: string) {
    return [...this.subscriptions].some((pattern) => {
      const a = pattern.split("/"),
        b = topic.split("/");
      return (
        a.length === b.length &&
        a.every((part, i) => part === "+" || part === b[i])
      );
    });
  }
  diagnostics() {
    return {
      dedupe: this.seen.size,
      rateKeys: this.topics.size,
      dropped: this.dropped,
    };
  }
  subscribe(topics: string[]) {
    topics = topics.filter(
      (topic) =>
        typeof topic === "string" &&
        topic.length <= 256 &&
        (this.subscriptions.has(topic) || this.subscriptions.size < 8),
    );
    topics.forEach((topic) => {
      if (this.subscriptions.size < 8) this.subscriptions.add(topic);
    });
    topics = topics.filter((topic) => this.subscriptions.has(topic));
    if (!topics.length) return;
    this.clients
      .filter((c) => c.connected)
      .forEach((c) => c.subscribe(topics, { qos: 1 }));
  }
  publish(topic: string, value: unknown, retain = false): boolean {
    if (this.closed) return false;
    const payload = JSON.stringify({ id: uid(), value });
    if (new TextEncoder().encode(payload).length > LIMITS.payloadBytes)
      return false;
    let sent = false;
    for (const client of this.clients) {
      const pending = Object.keys(client.outgoing).length;
      if (client.connected && pending < LIMITS.outgoingPerRelay) {
        client.publish(topic, payload, { qos: 1, retain });
        sent = true;
      }
    }
    return sent;
  }

  close() {
    this.closed = true;
    this.clients.forEach((client) => client.end(true));
    this.seen.clear();
    this.inbound.clear();
    this.topics.clear();
    this.subscriptions.clear();
  }
}
