import mqtt, { type MqttClient } from "mqtt";
import { uid } from "./crypto";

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
  private seen = new Map<string, number>();
  private closed = false;
  constructor(
    private onMessage: (topic: string, value: unknown) => void,
    private onStatus: (status: RelayStatus) => void,
    private onConnect: () => void,
    urls = relayUrls(),
  ) {
    this.clients = urls.map((url) => {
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
        if (this.closed || payload.length > 100000) return;
        try {
          const packet = JSON.parse(payload.toString()) as {
            id: string;
            value: unknown;
          };
          if (!packet?.id || this.seen.has(packet.id)) return;
          this.seen.set(packet.id, Date.now());
          if (this.seen.size > 2500)
            for (const [id, at] of this.seen)
              if (Date.now() - at > 60000) this.seen.delete(id);
          this.onMessage(topic, packet.value);
        } catch {
          /* Tráfego inválido nunca entra no protocolo. */
        }
      });
      return client;
    });
  }
  subscribe(topics: string[]) {
    topics.forEach((topic) => this.subscriptions.add(topic));
    this.clients
      .filter((c) => c.connected)
      .forEach((c) => c.subscribe(topics, { qos: 1 }));
  }
  publish(topic: string, value: unknown, retain = false): boolean {
    if (this.closed) return false;
    const payload = JSON.stringify({ id: uid(), value });
    const available = this.clients.filter((c) => c.connected);
    for (const c of available) c.publish(topic, payload, { qos: 1, retain });
    return available.length > 0;
  }
  close() {
    this.closed = true;
    this.clients.forEach((client) => client.end(true));
  }
}
