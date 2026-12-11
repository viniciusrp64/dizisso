import { useId } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Action, View } from "../engine/types";
import { COLORS } from "../engine/types";
import { formatCode } from "../network/crypto";
import { Pawn } from "./Board";
import { Icon } from "./Icon";
export function invitation(
  code: string,
  screen = false,
  hostFingerprint?: string,
) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("sala", code);
  if (screen) url.searchParams.set("screen", "1");
  if (hostFingerprint)
    url.hash = new URLSearchParams({ host: hostFingerprint }).toString();
  // Parâmetro local nunca vai para convites publicados.
  if (["localhost", "127.0.0.1"].includes(location.hostname)) {
    const test = new URLSearchParams(location.search).get("relay");
    if (test) url.searchParams.set("relay", test);
  }
  return url.href;
}
export function Lobby({
  view,
  send,
  copy,
  online,
  pending,
  onRules,
  onRemovePlayer,
  hostFingerprint,
}: {
  view: View;
  send: (a: Action) => void;
  copy: (text: string) => void;
  online: boolean;
  pending: boolean;
  onRules: () => void;
  onRemovePlayer: (playerId: string) => void;
  hostFingerprint?: string;
}) {
  const me = view.players.find((p) => p.id === view.me?.id);
  const startReasonId = useId();
  const disconnected = view.players.find((player) => !player.connected);
  const startReason =
    view.players.length < 3
      ? "São necessárias pelo menos três pessoas para começar."
      : !online
        ? "Aguardando a conexão da sala."
        : disconnected
          ? `Aguardando ${disconnected.name} reconectar.`
          : pending
            ? "Aguardando a confirmação da última ação."
            : "";
  return (
    <section className="lobby-layout">
      <div className="lobby-invite">
        <span className="eyebrow">A HISTÓRIA COMEÇA COM VOCÊS</span>
        <h1>
          Tem lugar para
          <br />
          <em>mais uma ideia.</em>
        </h1>
        <p>
          Peça para cada amigo abrir o link no celular.
          <br />O mesmo código reúne todo mundo.
        </p>
        <div className="invite-card">
          <div className="qr-box">
            <QRCodeSVG
              value={invitation(view.code, false, hostFingerprint)}
              size={164}
              bgColor="#fff9ed"
              fgColor="#15373b"
              marginSize={2}
              level="M"
            />
          </div>
          <div className="invite-code">
            <span className="tiny-label">CÓDIGO DA SALA</span>
            <button
              onClick={() => copy(view.code)}
              aria-label="Copiar código da sala"
            >
              {formatCode(view.code)}
              <Icon name="copy" />
            </button>
            <span>Aponte a câmera ou compartilhe o link.</span>
            <button
              className="button secondary"
              onClick={() =>
                copy(invitation(view.code, false, hostFingerprint))
              }
            >
              <Icon name="copy" />
              Copiar convite
            </button>
          </div>
        </div>
        {view.isOwner && (
          <p className="host-note">
            <Icon name="wifi" />
            Deixe este aparelho com o jogo aberto durante a partida.
          </p>
        )}
      </div>
      <div className="lobby-people">
        <div className="section-heading">
          <h2>A turma</h2>
          <div className="lobby-section-actions">
            <button className="text-button lobby-rules" onClick={onRules}>
              <Icon name="help" />
              Como jogar
            </button>
            <span className="count-pill">{view.players.length} / 10</span>
          </div>
        </div>
        {me && (
          <fieldset className="lobby-colors" disabled={!online || pending}>
            <legend>Seu bonequinho</legend>
            <div className="color-preview">
              <Pawn color={me.color} />
              <span>
                Sua cor: <strong>{COLORS[me.color].name}</strong>
              </span>
            </div>
            <p>Escolha uma cor livre. Cores em uso ficam reservadas.</p>
            <div className="color-options">
              {COLORS.map((color, index) => {
                const occupant = view.players.find((p) => p.color === index);
                const selected = me.color === index;
                const taken = !!occupant && !selected;
                return (
                  <button
                    key={color.name}
                    type="button"
                    data-testid={`lobby-color-${index}`}
                    aria-label={`Cor ${color.name}${selected ? ", sua cor" : taken ? `, em uso por ${occupant.name}` : ", disponível"}`}
                    aria-pressed={selected}
                    disabled={taken || selected}
                    title={taken ? `Em uso por ${occupant.name}` : color.name}
                    onClick={() => send({ type: "choose-color", color: index })}
                  >
                    <i style={{ background: color.hex }} aria-hidden="true" />
                    <span>
                      {color.name}
                      <small>
                        {selected ? "sua cor" : taken ? "em uso" : "livre"}
                      </small>
                    </span>
                    {selected && <Icon name="check" />}
                  </button>
                );
              })}
            </div>
            {pending && (
              <small className="color-pending" role="status">
                Confirmando escolha…
              </small>
            )}
          </fieldset>
        )}
        <div className="player-list">
          {view.players.map((player) => (
            <div
              className="player-row"
              key={player.id}
              data-testid="lobby-player"
            >
              <Pawn color={player.color} />
              <span className="player-row-name">
                <b>
                  {player.name}
                  {player.id === view.me?.id && <small>você</small>}
                </b>
                <span>
                  {player.connected ? "Pronto para imaginar" : "Reconectando…"}
                </span>
              </span>
              <span
                className="player-color"
                style={{ background: COLORS[player.color].hex }}
                title={COLORS[player.color].name}
              />
              {view.isOwner && player.id !== view.me?.id && (
                <button
                  className="icon-button remove-player"
                  onClick={() => onRemovePlayer(player.id)}
                  aria-label={`Retirar ${player.name}`}
                >
                  <Icon name="close" />
                </button>
              )}
            </div>
          ))}
        </div>
        {view.players.length < 10 && (
          <div className="empty-seat">
            <span>+</span>
            {view.players.length < 3
              ? `Falta${3 - view.players.length > 1 ? "m" : ""} ${Math.max(0, 3 - view.players.length)} para começar`
              : "Ainda cabe mais gente na história"}
          </div>
        )}
        {view.isOwner ? (
          <>
            <button
              className="button primary lobby-start"
              onClick={() => send({ type: "start" })}
              disabled={Boolean(startReason)}
              aria-describedby={startReason ? startReasonId : undefined}
            >
              <Icon name="sparkle" />
              Começar a partida
            </button>
            <p
              id={startReasonId}
              className="lobby-hint"
              role="status"
              hidden={!startReason}
            >
              {startReason}
            </p>
          </>
        ) : (
          <div className="waiting-note">
            <span className="pulse-orbit" />
            <span>Todo mundo aqui? Quem criou a sala inicia a partida.</span>
          </div>
        )}
        <p className="lobby-hint">
          Vocês podem jogar só com os celulares. A TV é opcional.
        </p>
      </div>
    </section>
  );
}
