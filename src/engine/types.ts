export type Phase =
  "lobby" | "clue" | "submit" | "vote" | "reveal" | "finished";
export type Reason = "clue" | "guess" | "all-or-none" | "decoy";
export type Player = {
  id: string;
  name: string;
  color: number;
  score: number;
  hand: number[];
  connected: boolean;
};
export type TableCard = { slot: number; cardId: number; ownerId: string };
export type Award = { playerId: string; points: number; reason: Reason };
export type Movement = {
  playerIds: string[];
  points: number;
  reason: Reason;
  from: Record<string, number>;
  to: Record<string, number>;
  startsAt: number;
  duration: number;
};
export type RoundResult = {
  correctSlot: number;
  correctCardId: number;
  correctVoters: string[];
  outcome: "balanced" | "all" | "none";
  awards: Award[];
  before: Record<string, number>;
  movements: Movement[];
  startsAt: number;
  spotlightUntil: number;
  endsAt: number;
  winners: string[];
};
export type GameState = {
  endedEarly?: boolean;
  notice?: string;
  version: 1;
  code: string;
  revision: number;
  phase: Phase;
  players: Player[];
  deck: number[];
  discard: number[];
  narratorIndex: number;
  round: number;
  clue: string;
  submissions: Record<string, number[]>;
  table: TableCard[];
  votes: Record<string, number>;
  result: RoundResult | null;
  target: number;
  createdAt: number;
};
export type Actor = { playerId: string | null; isOwner: boolean };
export type Action =
  | { type: "start" }
  | { type: "choose-color"; color: number }
  | { type: "clue"; cardId: number; clue: string }
  | { type: "submit"; cardIds: number[] }
  | { type: "vote"; slot: number }
  | { type: "next" }
  | { type: "rematch" }
  | { type: "remove"; playerId: string }
  | { type: "assist"; playerId: string }
  | { type: "skip-round" };
export type PublicPlayer = Omit<Player, "hand"> & {
  cardCount: number;
  submitted: boolean;
  voted: boolean;
};
export type View = {
  endedEarly?: boolean;
  notice?: string;
  version: 1;
  code: string;
  revision: number;
  phase: Phase;
  players: PublicPlayer[];
  narratorId: string | null;
  round: number;
  clue: string;
  target: number;
  table: { slot: number; cardId: number; ownerId?: string; votes?: string[] }[];
  result: RoundResult | null;
  deckCount: number;
  discardCount: number;
  me: {
    id: string;
    hand: number[];
    ownSlots: number[];
    vote: number | null;
    submitted: number[];
  } | null;
  isOwner: boolean;
  serverTime: number;
  selectionCount: number;
};

export const COLORS = [
  { name: "Coral", hex: "#ef806b", hue: 345 },
  { name: "Turquesa", hex: "#64d4c0", hue: 145 },
  { name: "Ouro", hex: "#f2c56b", hue: 22 },
  { name: "Azul", hex: "#7eaef2", hue: 192 },
  { name: "Rosa", hex: "#f098c0", hue: 285 },
  { name: "Lima", hex: "#bbd57b", hue: 60 },
  { name: "Lavanda", hex: "#baa4ef", hue: 222 },
  { name: "Laranja", hex: "#efa35f", hue: 0 },
  { name: "Gelo", hex: "#c9e8eb", hue: 155 },
  { name: "Esmeralda", hex: "#4ebc88", hue: 105 },
  { name: "Violeta", hex: "#8b66d6", hue: 260 },
  { name: "Carmesim", hex: "#c64562", hue: 345 },
] as const;

export const REASONS: Record<Reason, string> = {
  clue: "pela pista na medida",
  guess: "por acertar a carta",
  "all-or-none": "porque todos acertaram ou ninguém acertou",
  decoy: "pelos votos na própria carta",
};
