import { useId } from "react";
import { cardById, provisionalDeck } from "../cards";
import {
  useCardImage,
  failCardImage,
  loadCardImage,
} from "../hooks/useCardImage";

// Baralho de ensaio em SVG nativo. Troca automática por WebP quando as artes externas forem importadas.
// Motivos se cruzam para permitir pistas ambíguas; nenhum texto revela a associação.
function Motif({
  kind,
  ...props
}: {
  kind: number;
  transform?: string;
  fill?: string;
  opacity?: number;
}) {
  const motifs = [
    <>
      <path d="M-25-50h50v100h-50z" />
      <path d="M-17-41h34v82h-34z" fill="#142f44" />
      <circle cx="10" cy="4" r="3" fill="#f8ce8c" />
      <path d="M-24 50-47 73h94L24 50" opacity=".5" />
    </>,
    <path d="M12-43A44 44 0 1 0 39 28C7 34-14 6 12-43" />,
    <>
      <path d="M-52 20h104L25 53h-51z" />
      <path
        d="M0-52v69M-4-48-40 12h36z"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path d="M5-45v55h37Z" opacity=".65" />
    </>,
    <>
      <path d="M-5-50h10v106H-5z" />
      <path d="M0-64-35-10h18l-29 39h92L16-10h19z" />
      <circle cy="-25" r="8" fill="#fa966e" />
    </>,
    <>
      <circle
        cx="-16"
        cy="-19"
        r="26"
        fill="none"
        stroke="currentColor"
        strokeWidth="11"
      />
      <path
        d="m1 1 43 44-7 7-43-44m31 26 12-12m-1 23 12-12"
        stroke="currentColor"
        strokeWidth="10"
        fill="none"
      />
    </>,
    <>
      <path d="M-47-22q47-47 94 0-47 47-94 0" />
      <circle cy="-22" r="16" fill="#183746" />
      <circle cx="4" cy="-26" r="5" fill="#f2ddbc" />
      <path d="M0 6c-30 34-14 47 0 47s30-13 0-47" opacity=".8" />
    </>,
    <>
      <path d="M-47 49h20V25h20V1h20v-24h20v-25h17V49z" />
      <path d="M-47 59H50" stroke="currentColor" strokeWidth="3" />
    </>,
    <>
      <path
        d="M-32-51h64c0 35-26 33-26 51S32 17 32 51h-64C-32 17-6 17-6 0s-26-16-26-51"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
      />
      <path d="m-21 43 21-24 21 24zM-23-41h46L0-16z" />
    </>,
    <>
      <path d="M-50 11c8-29 34-37 50-13C16-26 42-18 50 11 24 4 13 15 0 30-13 15-24 4-50 11" />
      <path d="m0 30-9 24 20-7" />
    </>,
    <>
      <ellipse cy="-25" rx="33" ry="37" />
      <path d="m-7 11 7 9 7-9" />
      <path
        d="M0 20c-28 28 23 35 0 65"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
    </>,
    <>
      <path d="M-36 43v-67L0-56l36 32v67z" />
      <path d="M-13 43V3h26v40" fill="#193747" />
      <path
        d="m-48-20 48-42 48 42"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
      />
    </>,
    <>
      <path d="M0 58V-13" fill="none" stroke="currentColor" strokeWidth="5" />
      <path d="M0 3c-35-4-43-29-34-41C-9-38 5-23 0 3m0 23c36-3 45-29 35-40C9-14-4 1 0 26" />
      <circle cy="-44" r="17" opacity=".75" />
    </>,
  ];
  return <g {...props}>{motifs[kind % motifs.length]}</g>;
}
export function DreamArt({ cardId }: { cardId: number }) {
  const unique = useId().replaceAll(":", "");
  const palettes = [
    ["#1b3449", "#729fa9", "#f4c98b"],
    ["#352e49", "#c28d98", "#f2c386"],
    ["#143d3c", "#77a58d", "#e4b778"],
    ["#2b3959", "#7c9dbd", "#f7c8a2"],
    ["#493248", "#cb9ba7", "#ead299"],
    ["#28423b", "#9eae74", "#edc5a4"],
    ["#303454", "#8e93bc", "#f2b991"],
    ["#44353e", "#bf947b", "#f7d38c"],
    ["#204449", "#78b5b2", "#efb1a0"],
    ["#254052", "#8aa9b5", "#e7cb9c"],
    ["#453647", "#b39ab1", "#ecc5a0"],
    ["#2b4040", "#94ad91", "#f0bd7c"],
  ];
  const [dark, medium, light] = palettes[Math.floor((cardId - 1) / 10) % 12];
  const first = (cardId * 7 + Math.floor(cardId / 10)) % 12;
  const second = (first + 3 + (cardId % 7)) % 12;
  const third = (first + 7 + Math.floor(cardId / 7)) % 12;
  const flip = cardId % 2 ? 1 : -1;
  return (
    <svg
      viewBox="0 0 400 600"
      className="dream-art"
      role="img"
      aria-label="Ilustração do baralho de ensaio"
    >
      <defs>
        <linearGradient id={`sky${unique}`} x2=".6" y2="1">
          <stop stopColor={dark} />
          <stop offset="1" stopColor={medium} />
        </linearGradient>
        <radialGradient id={`glow${unique}`}>
          <stop stopColor={light} stopOpacity=".55" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
        <pattern
          id={`grain${unique}`}
          width="7"
          height="9"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="4" r=".65" fill="white" opacity=".13" />
        </pattern>
      </defs>
      <rect width="400" height="600" fill={`url(#sky${unique})`} />
      <circle
        cx={cardId % 2 ? 280 : 100}
        cy="170"
        r="180"
        fill={`url(#glow${unique})`}
      />
      {Array.from({ length: 15 }, (_, i) => (
        <circle
          key={i}
          cx={((i * 73 + cardId * 17) % 380) + 10}
          cy={((i * 59 + cardId * 13) % 300) + 15}
          r={(i % 3) + 1}
          fill={light}
          opacity=".65"
        />
      ))}
      <path
        d={`M0 390Q100 ${300 + (cardId % 90)} 210 405T400 355V600H0Z`}
        fill={dark}
        opacity=".55"
      />
      <path
        d="M0 455Q120 400 240 461T400 420V600H0Z"
        fill={dark}
        opacity=".7"
      />
      <ellipse cx="200" cy="480" rx="125" ry="19" fill={dark} opacity=".45" />
      <path
        d="M201 464c-40 34-2 65-48 136h104c-59-71-11-102-56-136"
        fill={light}
        opacity=".22"
      />
      <g fill={light} color={light}>
        <Motif
          kind={first}
          transform={`translate(200 325) scale(${flip * 1.55} 1.55)`}
        />
      </g>
      <g fill={light} color={light} opacity=".75">
        <Motif
          kind={second}
          transform={`translate(${cardId % 2 ? 82 : 315} 185) rotate(${cardId % 2 ? -18 : 15}) scale(.65)`}
        />
      </g>
      <g fill={medium} color={medium}>
        <Motif
          kind={third}
          transform={`translate(${cardId % 2 ? 310 : 80} 450) scale(.7)`}
        />
      </g>
      <path
        d="M82 515q123 35 238-5"
        stroke={light}
        strokeWidth="1.5"
        fill="none"
        opacity=".4"
      />
      <rect width="400" height="600" fill={`url(#grain${unique})`} />
    </svg>
  );
}
export function Card({
  cardId,
  className = "",
  back = false,
  onActivate,
  label = "Ampliar carta",
}: {
  cardId?: number;
  className?: string;
  back?: boolean;
  onActivate?: () => void;
  label?: string;
}) {
  const image = useCardImage(back ? undefined : cardId);
  const card = cardId ? cardById(cardId) : undefined;
  if (back || !cardId)
    return (
      <div
        className={`playing-card card-back ${className}`}
        aria-label="Verso da carta"
      >
        <div className="back-orbit" />
        <span>d</span>
        <i />
        <i />
      </div>
    );
  const description = card?.description?.trim();
  return (
    <div className={`playing-card ${className}`} data-card-id={cardId}>
      {card?.file && image.status === "ready" ? (
        <img
          src={image.src}
          alt={description || "Carta ilustrada"}
          draggable="false"
          onError={() => failCardImage(cardId, image.src)}
        />
      ) : !card?.file && provisionalDeck ? (
        <DreamArt cardId={cardId} />
      ) : (
        <div className="card-image-status" role="status">
          <span>
            {image.status === "error"
              ? "A imagem não carregou."
              : "Carregando imagem…"}
          </span>
          {image.status === "error" && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                loadCardImage(cardId, true);
              }}
            >
              Recarregar imagem
            </button>
          )}
        </div>
      )}
      {onActivate && image.status === "ready" && (
        <button
          type="button"
          className="card-open"
          aria-label={description ? `${label}. ${description}` : label}
          onClick={onActivate}
        />
      )}
    </div>
  );
}
