import { useEffect, useRef, useState } from "react";
import { useCardImage } from "../hooks/useCardImage";
import { Card } from "./Card";
import { Icon } from "./Icon";
type Item = {
  cardId: number;
  slot?: number;
  own?: boolean;
  selected?: boolean;
};
export function Carousel({
  items,
  onSelect,
  onSwipeUp,
  disabled = false,
  label = "Suas cartas",
  onZoom,
}: {
  items: Item[];
  onSelect: (index: number) => void;
  onSwipeUp?: (index: number) => void;
  disabled?: boolean;
  label?: string;
  onZoom: (cardId: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const activeImage = useCardImage(items[index]?.cardId);
  const [drag, setDrag] = useState<{ i: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; i: number } | null>(null);
  const hasDragged = useRef(false);
  const programmatic = useRef<number | null>(null);
  const key = items.map((i) => i.cardId).join(",");
  useEffect(() => {
    programmatic.current = null;
    setIndex(0);
    scroller.current?.scrollTo({ left: 0 });
    onSelect(0);
  }, [key]); // Cada mão/mesa começa na primeira carta.
  const go = (i: number) => {
    const next = Math.max(0, Math.min(items.length - 1, i));
    programmatic.current = next;
    const item = scroller.current?.children[next] as HTMLElement | undefined;
    if (item && scroller.current)
      scroller.current.scrollTo({
        left:
          item.offsetLeft -
          (scroller.current.clientWidth - item.clientWidth) / 2,
        behavior: "smooth",
      });
    setIndex(next);
    onSelect(next);
  };
  return (
    <section className="carousel-section" aria-label={label}>
      <p className="sr-only" role="status">
        {activeImage.status === "error"
          ? "A imagem não carregou."
          : activeImage.status === "idle" || activeImage.status === "loading"
            ? "Carregando imagem…"
            : ""}
      </p>
      <div
        className="carousel"
        ref={scroller}
        onPointerDownCapture={() => {
          programmatic.current = null;
        }}
        onScroll={() => {
          const element = scroller.current;
          if (!element) return;
          const center = element.scrollLeft + element.clientWidth / 2;
          let nearest = 0,
            distance = Infinity;
          Array.from(element.children).forEach((child, i) => {
            const node = child as HTMLElement;
            const d = Math.abs(node.offsetLeft + node.clientWidth / 2 - center);
            if (d < distance) {
              nearest = i;
              distance = d;
            }
          });
          if (programmatic.current !== null) {
            if (nearest === programmatic.current) programmatic.current = null;
            else return;
          }
          if (nearest !== index) {
            setIndex(nearest);
            onSelect(nearest);
          }
        }}
      >
        {items.map((item, i) => (
          <div
            className={`carousel-item ${i === index ? "is-active" : ""} ${item.selected ? "is-selected" : ""}`}
            key={item.cardId}
            data-index={i}
            style={{
              transform:
                drag?.i === i
                  ? `translateY(${drag.y}px) rotate(${drag.y / 30}deg)`
                  : undefined,
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              start.current = { x: e.clientX, y: e.clientY, i };
              hasDragged.current = false;
            }}
            onPointerMove={(e) => {
              if (
                !start.current ||
                start.current.i !== i ||
                disabled ||
                !onSwipeUp
              )
                return;
              const dx = e.clientX - start.current.x,
                dy = e.clientY - start.current.y;
              if (dy < -12 && Math.abs(dy) > Math.abs(dx) * 1.4) {
                hasDragged.current = true;
                setDrag({ i, y: Math.max(-140, dy * 0.7) });
              }
            }}
            onPointerUp={(e) => {
              if (
                start.current?.i === i &&
                e.clientY - start.current.y < -85 &&
                Math.abs(e.clientX - start.current.x) < 80 &&
                !disabled
              )
                onSwipeUp?.(i);
              start.current = null;
              setDrag(null);
            }}
            onPointerCancel={() => {
              start.current = null;
              setDrag(null);
            }}
          >
            {item.slot && (
              <span className="card-number" aria-label={`Carta ${item.slot}`}>
                {item.slot}
              </span>
            )}
            <div className="card-touch">
              <Card
                cardId={item.cardId}
                label={`${item.slot ? `Carta ${item.slot}` : `Sua carta ${i + 1}`}${item.own ? ", sua carta" : ""}, ampliar`}
                onActivate={() => {
                  if (!hasDragged.current) onZoom(item.cardId);
                }}
              />
              <span className="card-zoom">
                <Icon name="expand" />
              </span>
            </div>
            {item.own && <span className="own-card">Sua carta</span>}
            {item.selected && (
              <span className="selected-card">
                <Icon name="check" />
                Selecionada
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="carousel-controls">
        <button
          className="icon-button carousel-arrow"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Carta anterior"
        >
          <Icon name="chevronLeft" />
        </button>
        <div
          className="carousel-dots"
          aria-label={`Carta ${index + 1} de ${items.length}`}
        >
          {items.map((_, i) => (
            <button
              key={i}
              className={i === index ? "active" : ""}
              onClick={() => go(i)}
              aria-label={`Ir à carta ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
            />
          ))}
        </div>
        <button
          className="icon-button carousel-arrow"
          onClick={() => go(index + 1)}
          disabled={index === items.length - 1}
          aria-label="Próxima carta"
        >
          <Icon name="chevronRight" />
        </button>
      </div>
    </section>
  );
}
