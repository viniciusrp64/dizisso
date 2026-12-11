import { useEffect, useState } from "react";
import type { Action, View } from "../engine/types";
import { cleanDisplayText, CLUE_LIMIT } from "../engine/displayText";
import { Carousel } from "./Carousel";
import { Card } from "./Card";
import { Icon } from "./Icon";
import { cardsReady, useCardsReady } from "../hooks/useCardImage";
import { Pawn } from "./Board";

export function Play({
  view,
  send,
  zoom,
  pending,
  blocked,
}: {
  view: View;
  send: (a: Action) => void;
  zoom: (id: number) => void;
  pending: boolean;
  blocked: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [clue, setClue] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const story = view.players.find((p) => p.id === view.narratorId);
  const me = view.me;
  const isNarrator = me?.id === view.narratorId;
  const activeId =
    view.phase === "vote" ? view.table[index]?.cardId : me?.hand[index];
  const imagesReady = useCardsReady([
    ...selected,
    ...(activeId ? [activeId] : []),
  ]);
  const waiting =
    (view.phase === "clue" && !isNarrator) ||
    (view.phase === "submit" && (isNarrator || !!me?.submitted.length)) ||
    (view.phase === "vote" && !isNarrator && me?.vote !== null);
  useEffect(() => {
    setIndex(0);
    setSelected([]);
    setClue("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [view.phase, view.round]);
  const pickCards = (i: number, gesture = false) => {
    if (!me || pending || blocked) return;
    const id = me.hand[i];
    if (!id || !cardsReady([...selected, id])) return;
    if (view.phase === "clue" && isNarrator) {
      const cleaned = cleanDisplayText(clue, CLUE_LIMIT);
      if (!cleaned) {
        setNotice("Escreva uma pista antes de enviar sua carta.");
        document.getElementById("clue-field")?.focus();
        return;
      }
      send({ type: "clue", cardId: id, clue: cleaned });
    } else if (view.phase === "submit" && !isNarrator) {
      if (view.selectionCount === 1) send({ type: "submit", cardIds: [id] });
      else {
        if (selected.includes(id)) {
          if (!gesture) setSelected(selected.filter((c) => c !== id));
          return;
        }
        const cards = [...selected, id];
        setSelected(cards);
        if (cards.length === 2) send({ type: "submit", cardIds: cards });
      }
    }
  };
  const remaining =
    view.phase === "submit"
      ? view.players.filter((p) => !p.submitted).length
      : view.phase === "vote"
        ? view.players.filter((p) => p.id !== view.narratorId && !p.voted)
            .length
        : 0;
  if (!me) return null;
  if (waiting)
    return (
      <section className="play-screen waiting-screen">
        <span className="eyebrow">
          RODADA {String(view.round).padStart(2, "0")}
        </span>
        <div className="waiting-illustration">
          <Card back />
          <span className="floating-pawn">
            <Pawn
              color={view.players.find((p) => p.id === me.id)?.color ?? 0}
            />
          </span>
          <i>✦</i>
        </div>
        <h1>
          {view.phase === "clue"
            ? `${story?.name} está imaginando…`
            : view.phase === "submit"
              ? "Sua carta entrou na história."
              : isNarrator
                ? "Será que entenderam sua pista?"
                : "Seu voto está guardado."}
        </h1>
        {view.clue && <p className="waiting-clue">“{view.clue}”</p>}
        <p className="muted">
          {view.phase === "clue"
            ? "A próxima pista já vem. Seu celular avisa quando for a hora."
            : view.phase === "submit"
              ? `Esperando ${remaining} pessoa${remaining !== 1 ? "s" : ""} escolher${remaining !== 1 ? "em" : ""}.`
              : `Falta${remaining !== 1 ? "m" : ""} ${remaining} voto${remaining !== 1 ? "s" : ""}. A revelação aparece para todos juntos.`}
        </p>
        <div className="round-progress">
          {view.players
            .filter((p) => view.phase !== "vote" || p.id !== view.narratorId)
            .map((p) => (
              <span
                key={p.id}
                className={
                  (view.phase === "submit" ? p.submitted : p.voted)
                    ? "done"
                    : ""
                }
                title={p.name}
              >
                {(view.phase === "submit" ? p.submitted : p.voted) ? (
                  <Icon name="check" />
                ) : (
                  p.name[0]
                )}
              </span>
            ))}
        </div>
        <details className="waiting-hand">
          <summary>Ver minhas cartas</summary>
          <div>
            {me.hand.map((id) => (
              <div key={id}>
                <Card
                  cardId={id}
                  onActivate={() => zoom(id)}
                  label="Ampliar sua carta"
                />
              </div>
            ))}
          </div>
        </details>
      </section>
    );
  if (view.phase === "vote") {
    const current = view.table[index];
    const own = me.ownSlots.includes(current?.slot);
    return (
      <section className="play-screen vote-screen">
        <span className="eyebrow">
          RODADA {String(view.round).padStart(2, "0")} · HORA DE DESCOBRIR
        </span>
        <h1>
          {isNarrator
            ? "Será que entenderam sua pista?"
            : `Qual era a carta de ${story?.name}?`}
        </h1>
        <p className="clue-quote">“{view.clue}”</p>
        <Carousel
          items={view.table.map((c) => ({
            ...c,
            own: me.ownSlots.includes(c.slot),
          }))}
          onSelect={setIndex}
          onZoom={zoom}
          label="Cartas da rodada"
        />
        {isNarrator ? (
          <p className="muted">
            Veja as cartas enquanto a turma vota. Você não vota; os votos
            continuam secretos.
          </p>
        ) : (
          <div className="play-action">
            <p className="gesture-hint">
              {own
                ? "Essa é sua carta. Escolha outra para votar."
                : "Deslize para comparar. Toque na imagem para ampliar."}
            </p>
            <button
              className="button primary"
              disabled={own || pending || blocked || !current || !imagesReady}
              onClick={() => {
                if (cardsReady([current.cardId]))
                  send({ type: "vote", slot: current.slot });
              }}
            >
              {pending
                ? "Guardando seu voto…"
                : `Votar na carta ${current?.slot ?? ""}`}
            </button>
            <span className="action-caption">
              Seu voto fica secreto até todo mundo votar.
            </span>
          </div>
        )}
      </section>
    );
  }
  return (
    <section className="play-screen hand-screen">
      <span className="eyebrow">
        RODADA {String(view.round).padStart(2, "0")} ·{" "}
        {isNarrator ? "SUA VEZ DE NARRAR" : "SUA VEZ DE IMAGINAR"}
      </span>
      <h1>{isNarrator ? "Que história você vê?" : "Entre nessa história."}</h1>
      {isNarrator ? (
        <p className="phase-description">
          Escolha uma carta. Dê uma pista que deixe uma dúvida no ar.
        </p>
      ) : (
        <p className="clue-quote">“{view.clue}”</p>
      )}
      <Carousel
        items={me.hand.map((cardId) => ({
          cardId,
          selected: selected.includes(cardId),
        }))}
        onSelect={setIndex}
        onSwipeUp={(i) => pickCards(i, true)}
        disabled={pending || blocked || !imagesReady}
        onZoom={zoom}
      />
      <div className="play-action">
        {isNarrator && (
          <label className="clue-field">
            <span>Sua pista</span>
            <input
              id="clue-field"
              value={clue}
              onChange={(e) => {
                setClue(e.target.value);
                setNotice("");
              }}
              placeholder="Uma palavra, uma frase, um mistério…"
              autoComplete="off"
            />
          </label>
        )}
        {notice && (
          <p className="form-error" role="alert">
            {notice}
          </p>
        )}
        <p className="gesture-hint">
          <Icon name="up" />
          {view.selectionCount === 2 && !isNarrator
            ? `Escolha duas cartas · ${selected.length} de 2 selecionadas`
            : "Deslize para os lados. Arraste para cima para enviar."}
        </p>
        <button
          className="button primary"
          onClick={() => pickCards(index)}
          disabled={
            pending ||
            blocked ||
            !imagesReady ||
            (isNarrator && !cleanDisplayText(clue, CLUE_LIMIT))
          }
        >
          {pending
            ? "Enviando sua carta…"
            : isNarrator
              ? "Enviar carta e pista"
              : view.selectionCount === 2
                ? selected.includes(me.hand[index])
                  ? "Desmarcar esta carta"
                  : "Escolher esta carta"
                : "Enviar esta carta"}
        </button>
        <span className="action-caption">
          {isNarrator
            ? "Sua carta fica escondida até a votação."
            : "Tente fazer os outros acreditarem que a carta é sua."}
        </span>
      </div>
    </section>
  );
}
