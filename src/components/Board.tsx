import type { CSSProperties } from "react";
import { asset } from "../cards";
import { displayedScore } from "../engine/game";
import { COLORS, REASONS, type Movement, type View } from "../engine/types";
import { Card } from "./Card";
import { Icon } from "./Icon";
export function boardPosition(score: number) {
  const angle =
    Math.PI * 0.5 + (Math.max(0, Math.min(30, score)) * Math.PI * 2) / 31;
  return { x: 50 + Math.cos(angle) * 30.5, y: 50 + Math.sin(angle) * 30.5 };
}
export function Pawn({
  color,
  className = "",
  name,
}: {
  color: number;
  className?: string;
  name?: string;
}) {
  return (
    <span
      className={`pawn ${className}`}
      style={{ "--pawn-color": COLORS[color].hex } as CSSProperties}
      role={name ? "img" : undefined}
      aria-label={name}
    >
      <span
        className="pawn-tint"
        style={{
          maskImage: `url(${asset("assets/pawns/peao-base.png")})`,
          WebkitMaskImage: `url(${asset("assets/pawns/peao-base.png")})`,
        }}
      />
      <img src={asset("assets/pawns/peao-base.png")} alt="" draggable="false" />
    </span>
  );
}
function joinNames(names: string[]) {
  return names.length <= 1
    ? names[0]
    : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}
export function movementText(move: Movement, view: View): string {
  const names = move.playerIds.map(
    (id) => view.players.find((p) => p.id === id)?.name ?? "Jogador",
  );
  let reason = REASONS[move.reason];
  if (move.reason === "guess")
    reason = names.length > 1 ? "por acertarem a carta" : "por acertar a carta";
  if (move.reason === "all-or-none")
    reason =
      view.result?.outcome === "all"
        ? "porque todos acertaram"
        : "porque ninguém acertou";
  const sentence = (subject: string) =>
    `${subject} ${names.length > 1 ? "andam" : "anda"} ${move.points === 1 ? "uma casa" : `${["zero", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"][move.points] ?? move.points} casas`} ${reason}.`;
  const full = sentence(joinNames(names));
  return Array.from(full).length > 100
    ? sentence(`${names.length} jogadores`)
    : full;
}
export function currentMovement(view: View, now: number) {
  return view.result?.movements.find(
    (move) => now >= move.startsAt && now < move.startsAt + move.duration + 450,
  );
}
export function Board({
  view,
  now,
  presentation = false,
  onCard,
  compact = false,
}: {
  view: View;
  now: number;
  presentation?: boolean;
  onCard?: (id: number) => void;
  compact?: boolean;
}) {
  const result = view.result;
  const spotlight =
    presentation &&
    result &&
    now >= result.startsAt &&
    now < result.spotlightUntil;
  const movement = presentation ? currentMovement(view, now) : undefined;
  const movementCaption = movement ? movementText(movement, view) : "";
  const narrator = view.players.find((player) => player.id === view.narratorId);
  const announcement =
    movementCaption ||
    (spotlight
      ? `Esta era a carta de ${narrator?.name ?? "quem narrou"}.`
      : "");
  const trackResult = presentation ? result : null;
  return (
    <div
      className={`board-stage ${compact ? "board-compact" : ""} ${spotlight ? "spotlight" : ""}`}
      data-testid="board"
    >
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <div className="board-object">
        <img
          className="board-base"
          src={asset("assets/board/tabuleiro-base.webp")}
          alt="Tabuleiro de uma ilha imaginária visto de cima"
          draggable="false"
        />
        <svg className="board-route" viewBox="0 0 1000 1000" aria-hidden="true">
          <circle cx="500" cy="500" r="305" />
        </svg>
        {Array.from({ length: 31 }, (_, i) => {
          const p = boardPosition(i);
          return (
            <span
              key={i}
              className={`board-space ${i === 0 ? "space-start" : ""} ${i === 30 ? "space-finish" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
            >
              {i === 0 ? <Icon name="sparkle" /> : i}
            </span>
          );
        })}
        <div className="board-center">
          <span className="tiny-label">
            {view.phase === "lobby"
              ? "Sua próxima história"
              : `Rodada ${String(view.round).padStart(2, "0")}`}
          </span>
          <span className="board-wordmark">
            dizisso<span>✦</span>
          </span>
          {view.clue && <p>“{view.clue}”</p>}
          {!view.clue && (
            <span className="board-center-note">
              Uma pista. Muitas histórias.
            </span>
          )}
        </div>
        {view.table.map((card, i) => {
          const angle = -Math.PI / 2 + (i * Math.PI * 2) / view.table.length;
          const x = 50 + Math.cos(angle) * 43,
            y = 50 + Math.sin(angle) * 42;
          const correct = result?.correctSlot === card.slot;
          const owner = view.players.find((p) => p.id === card.ownerId);
          return (
            <div
              className={`table-card ${presentation && correct ? "correct-card" : ""}`}
              style={
                {
                  left: `${x}%`,
                  top: `${y}%`,
                  "--angle": `${Math.cos(angle) * 7}deg`,
                } as CSSProperties
              }
              key={card.slot}
            >
              <Card
                cardId={card.cardId}
                onActivate={onCard ? () => onCard(card.cardId) : undefined}
                label={`Carta ${card.slot}${presentation && correct ? ", carta do narrador" : ""}`}
              />
              <span className="table-number">{card.slot}</span>
              {presentation && owner && (
                <span
                  className="table-owner"
                  style={{ background: COLORS[owner.color].hex }}
                >
                  {owner.name}
                </span>
              )}
              {presentation && card.votes && (
                <span
                  className="table-votes"
                  aria-label={`${card.votes.length} votos nesta carta`}
                >
                  <b>{card.votes.length}</b>
                  <small>voto{card.votes.length !== 1 ? "s" : ""}</small>
                </span>
              )}
            </div>
          );
        })}
        {view.players.map((player, i) => {
          const score = displayedScore(
            player.id,
            player.score,
            trackResult,
            now,
          );
          const pos = boardPosition(score);
          const stacked = view.players.filter(
            (p) => displayedScore(p.id, p.score, trackResult, now) === score,
          );
          const position = stacked.findIndex((p) => p.id === player.id);
          const offset =
            stacked.length > 1
              ? {
                  x: Math.cos((position * Math.PI * 2) / stacked.length) * 2.3,
                  y: Math.sin((position * Math.PI * 2) / stacked.length) * 2,
                }
              : { x: 0, y: 0 };
          return (
            <div
              className={`board-pawn ${movement?.playerIds.includes(player.id) ? "pawn-moving" : ""}`}
              key={player.id}
              style={{
                left: `${pos.x + offset.x}%`,
                top: `${pos.y + offset.y}%`,
                zIndex: 50 + i,
              }}
              title={`${player.name}: ${score} casas`}
              data-player-id={player.id}
              data-score={score}
            >
              <Pawn
                color={player.color}
                name={`${player.name}, ${score} casas`}
              />
              <span
                className="pawn-name"
                style={{ background: COLORS[player.color].hex }}
              >
                {player.name}
              </span>
            </div>
          );
        })}
        {spotlight && (
          <div className="spotlight-card" key={result.correctCardId}>
            <Card
              cardId={result.correctCardId}
              onActivate={
                onCard ? () => onCard(result.correctCardId) : undefined
              }
              label="Ampliar carta do narrador"
            />
            <span>
              <Icon name="sparkle" />A carta do narrador
            </span>
            <b>{result.correctSlot}</b>
          </div>
        )}
      </div>
      {presentation && (
        <div
          className="movement-caption"
          key={movement?.startsAt ?? (spotlight ? "spotlight" : "between")}
        >
          {movement ? (
            <>
              <span className="tiny-label">Hora de caminhar</span>
              <p>{movementCaption}</p>
            </>
          ) : spotlight ? (
            <>
              <span className="tiny-label">Mistério revelado</span>
              <p>
                Esta era a carta de{" "}
                {view.players.find((p) => p.id === view.narratorId)?.name}.
              </p>
            </>
          ) : (
            <>
              <span className="tiny-label">
                {result && now >= result.endsAt
                  ? "Cada história conta"
                  : "Olhos no tabuleiro"}
              </span>
              <p>
                {result && now >= result.endsAt
                  ? result.winners.length
                    ? "Temos uma história vencedora!"
                    : "Prontos para mais uma pista?"
                  : "Vamos descobrir a carta e acompanhar os pontos."}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
