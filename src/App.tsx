import {
  browserStorage,
  readBrandValue,
  WIRE_NAMESPACE,
  writeBrandValue,
} from "./network/compat";
import { useEffect, useRef, useState } from "react";
import { CARD_IDS, provisionalDeck } from "./cards";
import { COLORS, type Action, type View } from "./engine/types";
import { displayedScore, hasPendingAssistAction } from "./engine/game";
import { Room, type RoomUpdate } from "./network/room";
import { readSession, sessionForEntry, type Session } from "./network/storage";
import { eraseLocalData } from "./network/retention";
import { formatCode, normalizeCode } from "./network/crypto";
import { useClock } from "./hooks/useClock";
import { useScreenWakeLock } from "./hooks/useScreenWakeLock";
import { useSound } from "./hooks/useSound";
import { Board, currentMovement, movementText, Pawn } from "./components/Board";
import { Card } from "./components/Card";
import { Home } from "./components/Home";
import { Icon } from "./components/Icon";
import { invitation, Lobby } from "./components/Lobby";
import { Modal } from "./components/Modal";
import { Play } from "./components/Play";
import { About } from "./components/About";
import { Rules } from "./components/Rules";

const initialState: RoomUpdate = {
  view: null,
  connection: "connecting",
  message: "",
  relays: { connected: 0, total: 2 },
  pending: false,
};
function centralRoundProgress(view: View): string {
  if (view.phase === "clue") return "Uma nova história já vai começar.";

  const participants = view.players.filter((p) => p.id !== view.narratorId);
  if (view.phase === "submit") {
    const submitted = participants.filter((p) => p.submitted).length;
    return `${submitted} de ${participants.length} pessoas com cartas enviadas`;
  }
  const voted = participants.filter((p) => p.voted).length;
  return `${voted} de ${participants.length} votos guardados`;
}

function describePhase(view: View, screen: boolean): string {
  const narrator = view.players.find((player) => player.id === view.narratorId);
  const narrating = !screen && view.me?.id === view.narratorId;
  const round = `Rodada ${view.round}.`;
  switch (view.phase) {
    case "lobby":
      return "Sala de espera.";
    case "clue":
      return narrating
        ? `${round} Sua vez de narrar.`
        : `${round} ${narrator?.name ?? "O narrador"} está imaginando.`;
    case "submit":
      return screen || narrating
        ? `${round} A turma está escolhendo as cartas.`
        : view.me?.submitted.length
          ? `${round} Suas cartas foram enviadas.`
          : `${round} Hora de escolher suas cartas.`;
    case "vote":
      return screen || narrating
        ? `${round} A turma está votando.`
        : view.me?.vote != null
          ? `${round} Seu voto está guardado.`
          : `${round} Hora de votar.`;
    case "reveal":
      return `${round} Confira os votos e os pontos.`;
    case "finished":
      return "Partida encerrada. Confira o placar final.";
  }
}

function ScoreStrip({
  view,
  now,
  presentation,
}: {
  view: View;
  now: number;
  presentation: boolean;
}) {
  return (
    <div className="score-strip" role="group" aria-label="Placar">
      {view.players.map((p) => (
        <div
          className={`score-chip ${p.id === view.me?.id ? "is-me" : ""}`}
          key={p.id}
        >
          <i style={{ background: COLORS[p.color].hex }} />
          <span>{p.name}</span>
          <b>
            {displayedScore(
              p.id,
              p.score,
              presentation ? view.result : null,
              now,
            )}
          </b>
        </div>
      ))}
    </div>
  );
}
function Podium({
  view,
  send,
  now,
}: {
  view: View;
  send: (action: Action) => void;
  now: number;
}) {
  const sorted = [...view.players].sort((a, b) => b.score - a.score);
  const winners = sorted.filter((p) => p.score === sorted[0].score);
  return (
    <section className="podium-screen">
      <span className="eyebrow">UMA HISTÓRIA PARA CONTAR</span>
      <div className="winner-crown">
        <Icon name="crown" />
      </div>
      <h1>
        {view.endedEarly ? (
          "Partida encerrada"
        ) : (
          <>
            {winners.length > 2
              ? `${winners.length} imaginações,`
              : winners.map((p) => p.name).join(" e ")}
            <br />
            <em>
              {winners.length > 2
                ? "uma vitória compartilhada."
                : winners.length > 1
                  ? "imaginaram mais longe."
                  : "imaginou mais longe."}
            </em>
          </>
        )}
      </h1>
      <p>
        {view.endedEarly
          ? "Restaram menos de três jogadores. O placar foi preservado, sem declarar vencedor."
          : "A melhor parte foi descobrir como vocês pensam."}
      </p>
      <div className="final-ranking">
        {sorted.map((p, i) => (
          <div key={p.id}>
            <span className="rank">
              {i > 0 && sorted[i - 1].score === p.score ? "=" : i + 1}
            </span>
            <Pawn color={p.color} />
            <b>{p.name}</b>
            <span>{p.score} casas</span>
          </div>
        ))}
      </div>
      {view.isOwner ? (
        <button
          className="button primary"
          onClick={() => send({ type: "rematch" })}
        >
          Mais uma história?
        </button>
      ) : (
        <p className="muted">Quem criou a sala pode preparar outra partida.</p>
      )}
      <details>
        <summary>Rever o tabuleiro</summary>
        <Board view={view} now={now} compact />
      </details>
    </section>
  );
}
export default function App() {
  const [saved, setSaved] = useState<Session | null>(() => readSession());
  const [room, setRoom] = useState<Room | null>(null);
  const roomRef = useRef<Room | null>(null);
  const gameRef = useRef<HTMLElement>(null);
  const focusedStage = useRef("");
  useEffect(() => {
    const erased = (event: StorageEvent) => {
      if (event.key !== "dizisso.erase.v1" || !event.newValue) return;
      setSaved(null);
      // A home tab must not keep a cached resume token/name after another tab erased it.
      if (!roomRef.current) location.replace(location.pathname);
    };
    window.addEventListener("storage", erased);
    return () => window.removeEventListener("storage", erased);
  }, []);
  const [state, setState] = useState<RoomUpdate>(initialState);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  const [rules, setRules] = useState(false);
  const [about, setAbout] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const [screen, setScreen] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    duration: number;
  } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.duration);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const [phaseAnnouncement, setPhaseAnnouncement] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [confirmAction, setConfirmAction] = useState<Action | null>(null);
  useScreenWakeLock(room);
  const lastSpokenMovement = useRef<number | null>(null);
  const { view } = state;
  const phaseMessage = view
    ? !view.me && room?.session.role === "player"
      ? "Você saiu da partida."
      : describePhase(view, screen)
    : "";
  const connectionMessage =
    state.connection === "connected"
      ? ""
      : state.message ||
        (state.connection === "connecting"
          ? "Conectando a sala…"
          : "Reconectando. Sua partida está guardada.");
  const presentation = !!view && view.phase === "reveal";
  const now = useClock(
    view?.serverTime,
    presentation ? view.result?.endsAt : undefined,
  );
  const sound = useSound();
  const [vibration, setVibration] = useState(
    () => readBrandValue("vibration") !== "false",
  );
  useEffect(() => {
    const syncVibration = (event: StorageEvent) => {
      if (event.storageArea !== browserStorage()) return;
      if (
        event.key === null ||
        event.key === "dizisso.vibration" ||
        event.key === `${WIRE_NAMESPACE}.vibration`
      )
        setVibration(readBrandValue("vibration") !== "false");
    };
    window.addEventListener("storage", syncVibration);
    return () => window.removeEventListener("storage", syncVibration);
  }, []);
  const toggleVibration = () => {
    const enabled = !vibration;
    setVibration(enabled);
    try {
      writeBrandValue("vibration", String(enabled));
    } catch {
      // A preferência ainda funciona nesta aba quando o armazenamento falha.
    }
  };
  const rawCode = normalizeCode(
    new URLSearchParams(location.search).get("sala") ?? "",
  );
  const narrationEnabled =
    presentation && screen && sound.enabled && "speechSynthesis" in window;
  const presentationDone = !!view?.result && now >= view.result.endsAt;
  const move = view ? currentMovement(view, now) : undefined;
  const send = (action: Action) => {
    sound.prime();
    roomRef.current?.send(action);
  };
  const notify = (message: string, duration = 3500) => {
    setToast({ message, duration });
  };
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(
        text.startsWith("http")
          ? "Convite copiado. Pode mandar para a turma!"
          : "Código copiado!",
      );
    } catch {
      notify(`Copie: ${text}`, 8000);
    }
  };
  const attach = async (
    factory: () => Promise<Room>,
    restoreDisplay = false,
  ) => {
    if (busy) return;
    setBusy(true);
    setError("");
    sound.prime();
    try {
      if (!crypto.subtle)
        throw new Error(
          "Abra o jogo pelo endereço HTTPS para conectar com segurança.",
        );
      const created = await factory();
      roomRef.current?.close();
      roomRef.current = created;
      setRoom(created);
      setScreen(
        (restoreDisplay &&
          readBrandValue(`display.${created.session.code}`) === "screen") ||
          created.session.role === "screen" ||
          (created.session.role === "host" &&
            created.session.playerId === null),
      );
      const url = new URL(location.href);
      url.searchParams.delete("sala");
      url.searchParams.delete("screen");
      url.hash = "";
      history.replaceState(null, "", url.href);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível abrir a sala.",
      );
    } finally {
      setBusy(false);
    }
  };
  const join = (
    code: string,
    name: string,
    asScreen: boolean,
    shortcut = false,
  ) => {
    if (code.length !== 8) {
      setError("O código da sala tem 8 caracteres.");
      return;
    }
    const pin =
      code === rawCode
        ? new URLSearchParams(location.hash.slice(1)).get("host")
        : null;
    if (pin !== null && !/^[a-f0-9]{64}$/.test(pin)) {
      setError("O convite está incompleto. Peça outro link ao organizador.");
      return;
    }
    // Outra aba pode ter mudado a sessão desde que a tela inicial abriu.
    const latest = readSession();
    const resume = sessionForEntry(latest, code, asScreen);
    if (sessionForEntry(saved, code, asScreen)?.clientId !== resume?.clientId) {
      setSaved(latest);
      setError("A sessão salva mudou. Confira a sala e tente de novo.");
      return;
    }
    const known = latest?.code === code ? latest.hostFingerprint : undefined;
    if (known && pin && known !== pin) {
      setError(
        "O convite não corresponde ao organizador da sala salva. Confira o link.",
      );
      return;
    }
    const hostFingerprint = known ?? pin ?? undefined;
    void attach(
      () =>
        resume
          ? Room.resume({ ...resume, hostFingerprint }, setState)
          : Room.join(code, name, asScreen, setState, hostFingerprint),
      shortcut,
    );
  };
  useEffect(
    () => () => {
      roomRef.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (!view) return;
    setZoom(null);
    setBoardOpen(false);
    setMenu(false);
    setConfirmAction(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [view?.phase, view?.round]);
  const dialogOpen =
    menu || rules || about || boardOpen || zoom !== null || leaving || confirmAction !== null;
  const stage = view ? `${view.round}:${view.phase}` : "";
  useEffect(() => {
    if (!stage) {
      focusedStage.current = "";
      setPhaseAnnouncement("");
      return;
    }
    if (dialogOpen) return;
    setPhaseAnnouncement(phaseMessage);
    if (focusedStage.current === stage) return;
    const frame = requestAnimationFrame(() => {
      const title = gameRef.current?.querySelector("h1");
      if (!title) return;
      focusedStage.current = stage;
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [dialogOpen, phaseMessage, stage]);
  useEffect(() => {
    if (!view || ["lobby", "finished"].includes(view.phase)) return;
    sound.chime(view.phase === "reveal");
    if (
      vibration &&
      document.visibilityState === "visible" &&
      navigator.vibrate
    )
      navigator.vibrate(
        view.phase === "clue" && view.me?.id === view.narratorId
          ? [70, 50, 70]
          : 35,
      );
  }, [view?.phase, view?.round]);
  useEffect(() => {
    if (move) sound.chime();
  }, [move?.startsAt]);
  useEffect(() => {
    if (!narrationEnabled) return;
    return () => {
      window.speechSynthesis.cancel();
      lastSpokenMovement.current = null;
    };
  }, [narrationEnabled, room]);
  useEffect(() => {
    if (
      !narrationEnabled ||
      !move ||
      !view ||
      (lastSpokenMovement.current !== null &&
        move.startsAt <= lastSpokenMovement.current)
    )
      return;
    const spoken = new SpeechSynthesisUtterance(movementText(move, view));
    spoken.lang = "pt-BR";
    spoken.rate = 1.05;
    lastSpokenMovement.current = move.startsAt;
    window.speechSynthesis.speak(spoken);
  }, [move?.startsAt, narrationEnabled, room]);
  const exit = async () => {
    await roomRef.current?.leave();
    roomRef.current = null;
    setRoom(null);
    setState(initialState);
    setSaved(readSession());
    setLeaving(false);
    setScreen(false);
    setMenu(false);
    setConfirmAction(null);
  };
  const showFinal = view?.phase === "finished";
  const offline =
    view?.isOwner && ["clue", "submit", "vote"].includes(view.phase)
      ? view.players.filter((p) => !p.connected)
      : [];
  const displayScreen = (value: boolean) => {
    try {
      if (room)
        writeBrandValue(
          `display.${room.session.code}`,
          value ? "screen" : "hand",
        );
    } catch {
      /* Display mode can still change without local persistence. */
    }
    setScreen(value);
  };
  if (!room)
    return (
      <Home
        initialCode={rawCode}
        saved={saved}
        busy={busy}
        error={error}
        onCreate={(name, asScreen) => {
          void attach(() => Room.create(name, asScreen, CARD_IDS, setState));
        }}
        onJoin={join}
        onResume={() => {
          if (saved)
            join(saved.code, saved.name, saved.playerId === null, true);
        }}
        onErase={() => {
          if (!eraseLocalData()) {
            setError(
              "O navegador bloqueou a remoção. Apague os dados deste site nas configurações do navegador.",
            );
            return;
          }
          location.replace(location.pathname);
        }}
      />
    );
  return (
    <main
      ref={gameRef}
      className={`game-shell ${screen ? "central-screen" : ""} ${presentation ? "presentation-screen" : ""}`}
      data-phase={view?.phase ?? "connecting"}
      data-connected={state.connection}
    >
      <p className="sr-only" role="status" data-testid="phase-status">
        {phaseAnnouncement}
      </p>
      <p className="sr-only" role="status">
        {connectionMessage}
      </p>
      <p className="sr-only" role="status">
        {view?.notice ?? ""}
      </p>
      <p className="sr-only" role="status" data-testid="toast-status">
        {toast?.message ?? ""}
      </p>
      <header className="game-header">
        <a
          className="brand"
          href={location.pathname}
          onClick={(event) => {
            event.preventDefault();
            setLeaving(true);
          }}
        >
          <Icon name="moon" />
          <span>
            dizisso<span className="brand-star">✦</span>
          </span>
        </a>
        <button
          className="room-code"
          onClick={() =>
            copy(
              invitation(
                room.session.code,
                false,
                room.session.hostFingerprint,
              ),
            )
          }
          aria-label="Copiar convite da sala"
        >
          <span>SALA</span>
          {formatCode(room.session.code)}
          <Icon name="copy" />
        </button>
        <div className="header-actions">
          {view && view.phase !== "lobby" && (
            <button
              className={`icon-button board-toggle ${boardOpen ? "active" : ""}`}
              aria-label="Ver tabuleiro"
              onClick={() => setBoardOpen(true)}
            >
              <Icon name="board" />
              <span>Tabuleiro</span>
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Opções da partida"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
          >
            <Icon name="more" />
          </button>
        </div>
      </header>
      {state.connection !== "connected" && (
        <div className={view ? "connection-note" : "connection-banner"}>
          {!view && <span className="spinner" />}
          {connectionMessage}
        </div>
      )}
      {offline.length > 0 && state.connection === "connected" && (
        <p className="connection-note" role="status">
          {offline.length === 1
            ? `${offline[0].name} está offline. Lugar guardado.`
            : `${offline.length} pessoas estão offline. Lugares guardados.`}
        </p>
      )}
      {state.message && state.connection === "connected" && (
        <div className="error-banner" role="alert">
          {state.message}
          <button
            className="icon-button"
            aria-label="Fechar aviso"
            onClick={() => room.dismissError()}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      {view ? (
        <>
          {view.notice && <p className="connection-banner">{view.notice}</p>}
          {!view.me && room.session.role === "player" ? (
            <section className="connecting-screen">
              <h1>Você saiu da partida.</h1>
              <p>
                O organizador retirou seu lugar. Você pode acompanhar como tela
                central.
              </p>
              <button className="button secondary" onClick={exit}>
                Voltar ao início
              </button>
            </section>
          ) : view.phase === "lobby" ? (
            <Lobby
              onRemovePlayer={(playerId) =>
                setConfirmAction({ type: "remove", playerId })
              }
              view={view}
              send={send}
              copy={copy}
              online={state.connection === "connected"}
              pending={state.pending}
              onRules={() => setRules(true)}
              hostFingerprint={room.session.hostFingerprint}
            />
          ) : showFinal ? (
            <Podium view={view} send={send} now={now} />
          ) : presentation ? (
            <section className="reveal-layout">
              <div className="reveal-heading">
                <span className="eyebrow">
                  RODADA {String(view.round).padStart(2, "0")} · A REVELAÇÃO
                </span>
                <h1>
                  {now < (view.result?.spotlightUntil ?? 0)
                    ? "Toda pista tem uma história."
                    : "Cada ideia leva mais longe."}
                </h1>
              </div>
              <Board view={view} now={now} presentation onCard={setZoom} />
              <ScoreStrip view={view} now={now} presentation />
              {presentationDone && (
                <div className="reveal-finish">
                  {view.result?.winners.length ? (
                    <button
                      className="button primary"
                      disabled={
                        !view.isOwner ||
                        state.pending ||
                        state.connection !== "connected"
                      }
                      onClick={() => send({ type: "next" })}
                    >
                      <Icon name="crown" />
                      Ver quem imaginou mais longe
                    </button>
                  ) : (
                    <button
                      className="button primary"
                      disabled={
                        !view.isOwner ||
                        state.pending ||
                        state.connection !== "connected"
                      }
                      onClick={() => send({ type: "next" })}
                    >
                      Próxima história
                    </button>
                  )}
                  {!view.isOwner && (
                    <p className="muted">
                      Quem criou a sala avança para a próxima história.
                    </p>
                  )}
                  <button
                    className="text-button"
                    onClick={() => setBoardOpen(true)}
                  >
                    Conferir votos e pontos
                  </button>
                </div>
              )}
            </section>
          ) : screen || !view.me ? (
            <section className="central-layout">
              <div className="central-heading">
                <span className="eyebrow">
                  RODADA {String(view.round).padStart(2, "0")} ·{" "}
                  {view.phase === "clue"
                    ? "NOVA PISTA"
                    : view.phase === "submit"
                      ? "ESCOLHENDO AS CARTAS"
                      : "VOTOS SECRETOS"}
                </span>
                <h1>
                  {view.phase === "clue"
                    ? `${view.players.find((p) => p.id === view.narratorId)?.name} está imaginando…`
                    : `“${view.clue}”`}
                </h1>
                <p>{centralRoundProgress(view)}</p>
              </div>
              <Board view={view} now={now} onCard={setZoom} />
              <ScoreStrip view={view} now={now} presentation={false} />
              {view.me && (
                <button
                  className="button secondary return-hand"
                  onClick={() => displayScreen(false)}
                >
                  <Icon name="cards" />
                  Voltar à minha mão
                </button>
              )}
            </section>
          ) : (
            <Play
              view={view}
              send={send}
              zoom={setZoom}
              pending={state.pending}
              blocked={state.connection !== "connected"}
            />
          )}
          {view.phase !== "lobby" && !presentation && !showFinal && !screen && (
            <footer className="play-footer">
              <span>
                <i
                  style={{
                    background:
                      COLORS[
                        view.players.find((p) => p.id === view.me?.id)?.color ??
                          0
                      ].hex,
                  }}
                />
                {view.players.find((p) => p.id === view.me?.id)?.name ??
                  "Acompanhando"}
              </span>
              <span>
                {view.round ? `Rodada ${view.round}` : ""}
                <span className="footer-dot">·</span>Até {view.target} casas
              </span>
              <button onClick={() => setRules(true)} aria-label="Como jogar">
                <Icon name="help" />
              </button>
            </footer>
          )}
        </>
      ) : (
        <section className="connecting-screen">
          <div className="connecting-cards">
            <Card back />
            <Card back />
          </div>
          <h1>Encontrando sua turma…</h1>
          <p>{state.message || "Só um instante para abrir a sala."}</p>
          <button className="button secondary" onClick={exit}>
            Voltar ao início
          </button>
        </section>
      )}
      {menu && (
        <Modal title="No seu ritmo" onClose={() => setMenu(false)}>
          <div className="options-list">
            {view?.me && (
              <button
                onClick={() => {
                  displayScreen(!screen);
                  setMenu(false);
                }}
              >
                <Icon name={screen ? "cards" : "board"} />
                <span>
                  <b>
                    {screen ? "Voltar à minha mão" : "Usar como tela central"}
                  </b>
                  <small>
                    {screen
                      ? "Acompanhe suas cartas neste aparelho."
                      : "Mostra o tabuleiro e oculta sua mão."}
                  </small>
                </span>
              </button>
            )}
            <button
              onClick={() => {
                setAbout(true);
                setMenu(false);
              }}
            >
              <Icon name="help" />
              <span>
                <b>Sobre o Dizisso</b>
                <small>Créditos, licença e privacidade.</small>
              </span>
            </button>
            <button onClick={sound.toggle}>
              <Icon name={sound.enabled ? "volume" : "mute"} />
              <span>
                <b>{sound.enabled ? "Som ligado" : "Som desligado"}</b>
                <small>
                  Toques suaves
                  {screen
                    ? " e leitura dos movimentos."
                    : " ao mudar de etapa."}
                </small>
              </span>
              <span
                className={`switch-indicator ${sound.enabled ? "on" : ""}`}
              />
            </button>
            <button
              type="button"
              role="switch"
              aria-label="Vibração"
              aria-checked={vibration}
              onClick={toggleVibration}
            >
              <Icon name="vibration" />
              <span>
                <b>Vibração</b>
                <small>Vibrações ao mudar de etapa.</small>
              </span>
              <span
                className={`switch-indicator ${vibration ? "on" : ""}`}
                aria-hidden="true"
              />
            </button>
            <button
              onClick={() =>
                copy(
                  invitation(
                    room.session.code,
                    false,
                    room.session.hostFingerprint,
                  ),
                )
              }
            >
              <Icon name="copy" />
              <span>
                <b>Convidar a turma</b>
                <small>Copiar o link desta sala.</small>
              </span>
            </button>
            <button
              onClick={() =>
                copy(
                  invitation(
                    room.session.code,
                    true,
                    room.session.hostFingerprint,
                  ),
                )
              }
            >
              <Icon name="expand" />
              <span>
                <b>Link para uma TV</b>
                <small>
                  Abra neste outro aparelho para acompanhar sem jogar.
                </small>
              </span>
            </button>
            <button
              onClick={() => {
                setRules(true);
                setMenu(false);
              }}
            >
              <Icon name="help" />
              <span>
                <b>Como jogar</b>
                <small>Relembre as pistas, os votos e os pontos.</small>
              </span>
            </button>
            {view?.isOwner &&
              !["lobby", "finished"].includes(view.phase) &&
              view.players
                .filter((p) => p.id !== view.me?.id)
                .map((p) => (
                  <button
                    key={`remove-${p.id}`}
                    disabled={view.phase === "reveal" && !presentationDone}
                    onClick={() => {
                      setConfirmAction({ type: "remove", playerId: p.id });
                      setMenu(false);
                    }}
                  >
                    <Icon name="users" />
                    <span>
                      <b>Retirar {p.name}</b>
                      <small>
                        {view.phase === "reveal" && !presentationDone
                          ? "Aguarde o fim dos movimentos."
                          : "Retirar da partida e reorganizar a próxima rodada."}
                      </small>
                    </span>
                  </button>
                ))}
            {view?.isOwner &&
              !["lobby", "reveal", "finished"].includes(view.phase) && (
                <>
                  {view.players
                    .filter(
                      (p) =>
                        !p.connected &&
                        hasPendingAssistAction(
                          view.phase,
                          p.id === view.narratorId,
                          p.submitted,
                          p.voted,
                        ),
                    )
                    .map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setConfirmAction({ type: "assist", playerId: p.id });
                          setMenu(false);
                        }}
                      >
                        <Icon name="users" />
                        <span>
                          <b>Ajudar {p.name}</b>
                          <small>
                            Faz uma escolha aleatória para quem está
                            desconectado.
                          </small>
                        </span>
                      </button>
                    ))}
                  <button
                    onClick={() => {
                      setConfirmAction({ type: "skip-round" });
                      setMenu(false);
                    }}
                  >
                    <Icon name="cards" />
                    <span>
                      <b>Pular esta rodada</b>
                      <small>Sem pontos. A próxima pessoa dá a pista.</small>
                    </span>
                  </button>
                </>
              )}
            <button
              onClick={() => {
                setLeaving(true);
                setMenu(false);
              }}
            >
              <Icon name="leave" />
              <span>
                <b>Sair da sala</b>
                <small>
                  {view?.isOwner
                    ? "A turma ficará esperando você retomar neste aparelho."
                    : "Seu lugar pode ser retomado neste aparelho."}
                </small>
              </span>
            </button>
          </div>
          <p className="network-note">
            Sala {formatCode(room.session.code)} ·{" "}
            {state.relays.connected ? "Conectada" : "Conectando"}
            {provisionalDeck ? " · Baralho de ensaio" : ""}
          </p>
        </Modal>
      )}
      {about && <About onClose={() => setAbout(false)} />}
      {rules && (
        <Modal title="Como jogar Dizisso" onClose={() => setRules(false)}>
          <Rules onClose={() => setRules(false)} />
        </Modal>
      )}
      {zoom !== null && (
        <Modal title="Olhe de perto" onClose={() => setZoom(null)}>
          <div className="zoomed-card">
            <Card cardId={zoom} />
          </div>
          <p className="zoom-caption">Cada detalhe pode contar uma história.</p>
        </Modal>
      )}
      {boardOpen && view && (
        <Modal
          title="A história até aqui"
          wide
          onClose={() => setBoardOpen(false)}
        >
          <Board
            view={view}
            now={now}
            presentation={presentation}
            onCard={(id) => {
              setBoardOpen(false);
              setZoom(id);
            }}
          />
          <ScoreStrip view={view} now={now} presentation={presentation} />
          {view.result && (
            <div className="round-details">
              <h3>Pontos desta rodada</h3>
              {view.result.awards.map((a, i) => (
                <p key={i}>
                  <span>
                    {view.players.find((p) => p.id === a.playerId)?.name}
                  </span>
                  <b>+{a.points}</b>
                  <small>
                    {a.reason === "clue"
                      ? "pista na medida"
                      : a.reason === "guess"
                        ? "acertou a carta"
                        : a.reason === "decoy"
                          ? "votos na própria carta"
                          : view.result?.outcome === "all"
                            ? "todos acertaram"
                            : "ninguém acertou"}
                  </small>
                </p>
              ))}
            </div>
          )}
        </Modal>
      )}
      {leaving && (
        <Modal title="Sair desta história?" onClose={() => setLeaving(false)}>
          <p>
            {view?.isOwner
              ? "A sala depende deste aparelho. A turma vai esperar até você retomar o jogo aqui."
              : "Suas cartas e seus pontos continuam na sala. Você pode retomar seu lugar neste aparelho."}
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setLeaving(false)}
            >
              Ficar na partida
            </button>
            <button className="button danger" onClick={exit}>
              Sair e guardar lugar
            </button>
          </div>
        </Modal>
      )}
      {confirmAction && (
        <Modal
          title={
            confirmAction.type === "remove"
              ? `Retirar ${view?.players.find((p) => p.id === confirmAction.playerId)?.name}?`
              : confirmAction.type === "assist"
                ? "Fazer uma escolha aleatória?"
                : "Pular esta rodada?"
          }
          onClose={() => setConfirmAction(null)}
        >
          <p>
            {confirmAction.type === "remove"
              ? view?.phase === "lobby"
                ? "Essa pessoa será retirada da sala de espera."
                : view && view.players.length <= 3
                  ? "Restarão menos de três jogadores e a partida será encerrada, sem declarar vencedor."
                  : "A pessoa sai do tabuleiro. Uma rodada ainda não pontuada será cancelada sem pontos; pontos já revelados serão mantidos. A vez passa para a próxima pessoa e o jogo continua."
              : confirmAction.type === "assist"
                ? "O jogo vai escolher uma carta ou voto ao acaso para a pessoa desconectada. Ela poderá retomar depois."
                : "As cartas já enviadas vão para o descarte, ninguém pontua e a vez passa para a próxima pessoa."}
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setConfirmAction(null)}
            >
              Cancelar
            </button>
            <button
              className="button primary"
              onClick={() => {
                send(confirmAction);
                setConfirmAction(null);
              }}
            >
              Confirmar
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" aria-hidden="true">
          {toast.message}
        </div>
      )}
    </main>
  );
}
