import { WIRE_NAMESPACE } from "./compat";
import {
  act,
  addPlayer,
  createGame,
  project,
  setConnected,
} from "../engine/game";
import type { Action, Actor, Phase, View } from "../engine/types";
import {
  generateCode,
  makeIdentity,
  roomCrypto,
  seal,
  sharedKey,
  uid,
  unseal,
  type Sealed,
} from "./crypto";
import { Relay, type RelayStatus } from "./relay";
import {
  type Auth,
  type HostSnapshot,
  type Session,
  clearSession,
  readHost,
  saveHost,
  saveSession,
} from "./storage";

export type Connection = "connecting" | "connected" | "reconnecting" | "error";
export type RoomUpdate = {
  view: View | null;
  connection: Connection;
  message: string;
  relays: RelayStatus;
  pending: boolean;
};
type Envelope = { kind: "hello"; id: string; publicKey: JsonWebKey };
type Notice = { publicKey: JsonWebKey; epoch: string; at: number; version: 1 };
type Request =
  | { kind: "login"; token: string; role: "player" | "screen"; name: string }
  | { kind: "action"; action: Action; id: string; round: number; phase: Phase }
  | { kind: "ping" };
type Reply =
  | {
      kind: "view";
      view: View;
      ack?: string;
      playerId: string | null;
      token: string;
    }
  | { kind: "error"; message: string; ack?: string };
type Peer = {
  key: CryptoKey;
  publicKey: string;
  auth: Auth | null;
  lastSeen: number;
};

export class Room {
  session: Session;
  private current: RoomUpdate = {
    view: null,
    connection: "connecting",
    message: "",
    relays: { connected: 0, total: 2 },
    pending: false,
  };
  private relay!: Relay;
  private room!: Awaited<ReturnType<typeof roomCrypto>>;
  private identity!: Awaited<ReturnType<typeof makeIdentity>>;
  private host: HostSnapshot | null = null;
  private peers = new Map<string, Peer>();
  private epoch = uid();
  private hostEpoch = "";
  private authenticatedEpoch = "";
  private clientKey: CryptoKey | null = null;
  private hostPublic = "";
  private serial: Promise<unknown> = Promise.resolve();
  private seenActions = new Map<string, number>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private closed = false;
  private lastViewAt = 0;
  private lastHelloAt = 0;
  private pendingAction: {
    action: Action;
    id: string;
    at: number;
    round: number;
    phase: Phase;
  } | null = null;
  private releaseHostLock: (() => void) | null = null;
  private listener: (value: RoomUpdate) => void;

  private constructor(session: Session, listener: (value: RoomUpdate) => void) {
    this.session = session;
    this.listener = listener;
  }
  static async create(
    name: string,
    screen: boolean,
    cardIds: number[],
    listener: (value: RoomUpdate) => void,
  ) {
    const code = generateCode();
    const ownerId = screen ? null : uid();
    const room = new Room(
      {
        code,
        role: "host",
        playerId: ownerId,
        token: uid(),
        name,
        clientId: uid(),
      },
      listener,
    );
    room.identity = await makeIdentity();
    let state = createGame(code, cardIds);
    if (ownerId) state = addPlayer(state, ownerId, name);
    room.host = {
      version: 1,
      state,
      identity: room.identity.saved,
      auth: {},
      ownerId,
    };
    saveHost(room.host);
    saveSession(room.session);
    await room.initialize();
    return room;
  }
  static async join(
    code: string,
    name: string,
    screen: boolean,
    listener: (value: RoomUpdate) => void,
  ) {
    const room = new Room(
      {
        code,
        role: screen ? "screen" : "player",
        playerId: null,
        token: "",
        name,
        clientId: uid(),
      },
      listener,
    );
    room.identity = await makeIdentity();
    saveSession(room.session);
    await room.initialize();
    return room;
  }
  static async resume(session: Session, listener: (value: RoomUpdate) => void) {
    const room = new Room(session, listener);
    if (session.role === "host") {
      room.host = readHost(session.code);
      if (!room.host)
        throw new Error(
          "A sala salva não está mais neste aparelho. Crie outra partida.",
        );
      room.identity = await makeIdentity(room.host.identity);
    } else room.identity = await makeIdentity();
    await room.initialize();
    return room;
  }
  private update(changes: Partial<RoomUpdate>) {
    if (this.closed) return;
    this.current = { ...this.current, ...changes };
    this.listener(this.current);
  }
  private async initialize() {
    if (this.host && navigator.locks) {
      // Duas abas do mesmo aparelho não podem publicar autoridades concorrentes para a sala.
      await new Promise<void>((resolve, reject) => {
        void navigator.locks.request(
          `${WIRE_NAMESPACE}-host-${this.session.code}`,
          { ifAvailable: true },
          async (lock) => {
            if (!lock) {
              reject(
                new Error(
                  "Esta sala já está aberta em outra aba deste aparelho. Volte à aba da partida.",
                ),
              );
              return;
            }
            await new Promise<void>((release) => {
              this.releaseHostLock = release;
              resolve();
            });
          },
        );
      });
      for (const player of this.host.state.players)
        this.host.state = setConnected(
          this.host.state,
          player.id,
          player.id === this.host.ownerId,
        );
    }
    this.room = await roomCrypto(this.session.code);
    this.relay = new Relay(
      (topic, value) => {
        this.serial = this.serial
          .then(() => this.receive(topic, value))
          .catch(() => {
            /* Pacotes sem autenticação são ignorados. */
          });
      },
      (relays) => {
        this.update({ relays });
        if (!relays.connected)
          this.update({
            connection: this.current.view ? "reconnecting" : "connecting",
            message: "Conectando a sala…",
          });
      },
      () => {
        if (this.host) {
          void this.announce();
          this.deliver();
        } else void this.hello();
      },
    );
    this.relay.subscribe(
      this.host
        ? [`${this.room.topic}/hello`, `${this.room.topic}/up/+`]
        : [
            `${this.room.topic}/info`,
            `${this.room.topic}/down/${this.session.clientId}`,
          ],
    );
    if (this.host) this.deliver();
    this.timer = setInterval(() => this.tick(), 4000);
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("online", this.onOnline);
  }
  private onVisibility = () => {
    if (document.visibilityState === "visible") {
      this.lastViewAt = Date.now();
      this.onOnline();
    }
  };
  private onOnline = () => {
    if (this.host) {
      void this.announce();
      this.broadcast();
    } else {
      void this.hello();
      void this.sendRequest({ kind: "ping" });
    }
  };
  private ownerActor(): Actor {
    return { playerId: this.host?.ownerId ?? null, isOwner: true };
  }
  private persist() {
    if (this.host) {
      try {
        saveHost(this.host);
      } catch {
        this.update({
          message:
            "Não foi possível salvar neste aparelho. Mantenha esta aba aberta.",
        });
      }
    }
  }
  private async announce() {
    if (!this.host || this.closed) return;
    const notice: Notice = {
      version: 1,
      publicKey: this.identity.saved.publicKey,
      epoch: this.epoch,
      at: Date.now(),
    };
    this.relay.publish(
      `${this.room.topic}/info`,
      await seal(this.room.key, notice, `${this.room.topic}/info`),
      true,
    );
  }
  private async hello() {
    if (this.host || !this.hostEpoch || Date.now() - this.lastHelloAt < 1800)
      return;
    this.lastHelloAt = Date.now();
    const value: Envelope = {
      kind: "hello",
      id: this.session.clientId,
      publicKey: this.identity.saved.publicKey,
    };
    this.relay.publish(
      `${this.room.topic}/hello`,
      await seal(this.room.key, value, `${this.room.topic}/hello`),
    );
    // A pequena espera deixa o host concluir a chave ECDH; retransmissão de login é idempotente.
    setTimeout(() => {
      if (!this.closed)
        void this.sendRequest({
          kind: "login",
          token: this.session.token,
          role: this.session.role === "screen" ? "screen" : "player",
          name: this.session.name,
        });
    }, 200);
  }
  private async sendRequest(request: Request) {
    if (!this.clientKey || this.closed) return;
    const topic = `${this.room.topic}/up/${this.session.clientId}`;
    this.relay.publish(topic, {
      epoch: this.hostEpoch,
      sealed: await seal(this.clientKey, request, topic),
    });
  }
  private async reply(id: string, reply: Reply) {
    const peer = this.peers.get(id);
    if (!peer || this.closed) return;
    const topic = `${this.room.topic}/down/${id}`;
    this.relay.publish(topic, {
      epoch: this.epoch,
      sealed: await seal(peer.key, reply, topic),
    });
  }
  private async receive(topic: string, raw: unknown) {
    if (this.closed) return;
    if (this.host) {
      if (topic.endsWith("/hello")) {
        const hello = await unseal<Envelope>(
          this.room.key,
          raw as Sealed,
          topic,
        );
        if (hello.kind !== "hello" || !/^[a-f0-9-]{36}$/.test(hello.id)) return;
        const old = this.peers.get(hello.id);
        const key = await sharedKey(
          this.identity.pair.privateKey,
          hello.publicKey,
          this.session.code,
        );
        const publicKey = JSON.stringify(hello.publicKey);
        this.peers.set(hello.id, {
          key,
          publicKey,
          auth: old?.publicKey === publicKey ? old.auth : null,
          lastSeen: Date.now(),
        });
        return;
      }
      const id = topic.split("/").pop()!;
      const peer = this.peers.get(id);
      const packet = raw as { epoch: string; sealed: Sealed };
      if (!peer || packet.epoch !== this.epoch) return;
      const message = await unseal<Request>(peer.key, packet.sealed, topic);
      peer.lastSeen = Date.now();
      if (message.kind === "login") {
        try {
          let auth = this.host.auth[id];
          if (auth) {
            if (
              auth.token !== message.token &&
              !(peer.auth === auth && !message.token)
            )
              throw new Error(
                "Este lugar já está em uso. Entre novamente pela tela inicial.",
              );
          } else {
            if (!["player", "screen"].includes(message.role))
              throw new Error("Entrada inválida.");
            if (
              typeof message.name !== "string" ||
              message.name.length > 100 ||
              Object.keys(this.host.auth).length >= 40
            )
              throw new Error(
                "Entrada inválida ou limite de aparelhos desta sala atingido.",
              );
            const playerId = message.role === "player" ? uid() : null;
            if (playerId)
              this.host.state = addPlayer(
                this.host.state,
                playerId,
                message.name,
              );
            auth = {
              token: uid(),
              playerId,
              name: message.name.slice(0, 22),
              role: message.role,
            };
            this.host.auth[id] = auth;
          }
          peer.auth = auth;
          if (auth.playerId)
            this.host.state = setConnected(
              this.host.state,
              auth.playerId,
              true,
            );
          this.persist();
          this.broadcast();
        } catch (error) {
          await this.reply(id, {
            kind: "error",
            message:
              error instanceof Error
                ? error.message
                : "Não foi possível entrar.",
          });
        }
      } else if (peer.auth) {
        if (peer.auth.playerId)
          this.host.state = setConnected(
            this.host.state,
            peer.auth.playerId,
            true,
          );
        if (message.kind === "action") {
          if (typeof message.id !== "string" || message.id.length > 80) return;
          if (this.seenActions.has(message.id)) {
            await this.sendView(id, message.id);
            return;
          }
          try {
            if (
              message.round !== this.host.state.round ||
              message.phase !== this.host.state.phase
            )
              throw new Error(
                "A rodada já avançou. Acompanhe a etapa atual para jogar.",
              );
            this.host.state = act(
              this.host.state,
              { playerId: peer.auth.playerId, isOwner: false },
              message.action,
            );
            this.seenActions.set(message.id, Date.now());
            this.persist();
            this.broadcast();
            await this.sendView(id, message.id);
          } catch (error) {
            await this.reply(id, {
              kind: "error",
              message:
                error instanceof Error
                  ? error.message
                  : "Não foi possível jogar.",
              ack: message.id,
            });
          }
        } else if (message.kind === "ping") await this.sendView(id);
      }
    } else if (topic.endsWith("/info")) {
      const notice = await unseal<Notice>(this.room.key, raw as Sealed, topic);
      if (notice.version !== 1 || Math.abs(Date.now() - notice.at) > 60000)
        return;
      const fingerprint = JSON.stringify(notice.publicKey);
      if (
        !this.clientKey ||
        notice.epoch !== this.hostEpoch ||
        fingerprint !== this.hostPublic
      ) {
        this.authenticatedEpoch = "";
        this.update({
          connection: this.current.view ? "reconnecting" : "connecting",
          message: this.current.view
            ? "Retomando a sala com o organizador…"
            : "Entrando na sala…",
        });
        this.hostEpoch = notice.epoch;
        this.hostPublic = fingerprint;
        this.clientKey = await sharedKey(
          this.identity.pair.privateKey,
          notice.publicKey,
          this.session.code,
        );
        this.lastHelloAt = 0;
        await this.hello();
      } else if (this.current.connection !== "connected") await this.hello();
    } else {
      const packet = raw as { epoch: string; sealed: Sealed };
      if (!this.clientKey || packet.epoch !== this.hostEpoch) return;
      const message = await unseal<Reply>(this.clientKey, packet.sealed, topic);
      if (message.kind === "view") {
        const resuming =
          this.authenticatedEpoch !== this.hostEpoch ||
          this.current.connection !== "connected";
        this.authenticatedEpoch = this.hostEpoch;
        if (message.ack === this.pendingAction?.id) this.pendingAction = null;
        if (
          !resuming &&
          this.current.view &&
          message.view.revision < this.current.view.revision
        ) {
          this.update({ pending: !!this.pendingAction });
          return;
        }
        this.session.token = message.token;
        this.session.playerId = message.playerId;
        saveSession(this.session);
        this.lastViewAt = Date.now();
        if (resuming && this.pendingAction) {
          if (
            this.pendingAction.round === message.view.round &&
            this.pendingAction.phase === message.view.phase
          ) {
            this.pendingAction.at = Date.now();
            void this.sendRequest({
              kind: "action",
              action: this.pendingAction.action,
              id: this.pendingAction.id,
              round: this.pendingAction.round,
              phase: this.pendingAction.phase,
            });
          } else this.pendingAction = null;
        }
        this.update({
          view: message.view,
          connection: "connected",
          message: "",
          pending: !!this.pendingAction,
        });
      } else if (message.kind === "error") {
        if (!message.ack || message.ack === this.pendingAction?.id)
          this.pendingAction = null;
        this.update({
          connection: this.current.view ? this.current.connection : "error",
          message: message.message,
          pending: false,
        });
      }
    }
  }
  private deliver() {
    if (!this.host) return;
    this.update({
      view: project(this.host.state, this.ownerActor()),
      connection: this.current.relays.connected ? "connected" : "connecting",
    });
  }
  private async sendView(id: string, ack?: string) {
    const auth = this.peers.get(id)?.auth;
    if (!this.host || !auth) return;
    await this.reply(id, {
      kind: "view",
      view: project(this.host.state, {
        playerId: auth.playerId,
        isOwner: false,
      }),
      ack,
      playerId: auth.playerId,
      token: auth.token,
    });
  }
  private broadcast() {
    this.deliver();
    for (const [id, peer] of this.peers) if (peer.auth) void this.sendView(id);
  }
  private tick() {
    if (this.closed) return;
    if (this.host) {
      void this.announce();
      let changed = false;
      for (const peer of this.peers.values()) {
        if (peer.auth?.playerId && Date.now() - peer.lastSeen > 32000) {
          const next = setConnected(this.host.state, peer.auth.playerId, false);
          if (next !== this.host.state) {
            this.host.state = next;
            changed = true;
          }
        }
      }
      if (changed) {
        this.persist();
        this.broadcast();
      }
      // Heartbeat mantém as telas sincronizadas sem reiniciar negociação após suspensão.
      else
        for (const [id, peer] of this.peers)
          if (peer.auth && Date.now() - peer.lastSeen < 45000)
            void this.sendView(id);
      if (this.seenActions.size > 1000)
        for (const [id, at] of this.seenActions)
          if (Date.now() - at > 300000) this.seenActions.delete(id);
    } else {
      if (this.lastViewAt && Date.now() - this.lastViewAt > 18000)
        this.update({
          connection: "reconnecting",
          message: "Aguardando o organizador reconectar…",
        });
      if (
        !this.current.view &&
        this.current.connection !== "error" &&
        Date.now() - this.lastHelloAt > 12000
      )
        this.update({
          message:
            "Procurando a sala. Confira o código e mantenha o organizador com o jogo aberto.",
        });
      if (!this.current.view || this.current.connection !== "connected")
        void this.hello();
      else void this.sendRequest({ kind: "ping" });
      if (this.pendingAction && Date.now() - this.pendingAction.at > 3500) {
        this.pendingAction.at = Date.now();
        void this.sendRequest({
          kind: "action",
          action: this.pendingAction.action,
          id: this.pendingAction.id,
          round: this.pendingAction.round,
          phase: this.pendingAction.phase,
        });
      }
    }
  }
  send(action: Action) {
    this.update({ message: "" });
    if (this.host) {
      try {
        this.host.state = act(this.host.state, this.ownerActor(), action);
        this.persist();
        this.broadcast();
      } catch (error) {
        this.update({
          message:
            error instanceof Error ? error.message : "Não foi possível jogar.",
        });
      }
    } else {
      if (this.pendingAction) return;
      if (!this.current.view) return;
      this.pendingAction = {
        action,
        id: uid(),
        at: Date.now(),
        round: this.current.view.round,
        phase: this.current.view.phase,
      };
      this.update({ pending: true });
      void this.sendRequest({
        kind: "action",
        action,
        id: this.pendingAction.id,
        round: this.pendingAction.round,
        phase: this.pendingAction.phase,
      });
    }
  }
  dismissError() {
    this.update({ message: "" });
  }
  close(forget = false) {
    this.closed = true;
    if (this.timer) clearInterval(this.timer);
    this.relay?.close();
    this.releaseHostLock?.();
    this.releaseHostLock = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("online", this.onOnline);
    if (forget) clearSession();
  }
}
