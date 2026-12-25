import type {
  Action,
  Actor,
  Award,
  GameState,
  Movement,
  Phase,
  Player,
  RoundResult,
  View,
} from "./types";

import { COLORS } from "./types";

export class RuleError extends Error {}
export type Random = () => number;

export function hasPendingAssistAction(
  phase: Phase,
  isNarrator: boolean,
  submitted: boolean,
  voted: boolean,
): boolean {
  return (
    !isNarrator &&
    ((phase === "submit" && !submitted) || (phase === "vote" && !voted))
  );
}

export const secureRandom: Random = () =>
  crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
export function shuffle<T>(items: T[], random: Random = secureRandom): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RuleError(message);
}
export function createGame(
  code: string,
  cardIds: number[],
  now = Date.now(),
  random = secureRandom,
): GameState {
  requireRule(
    cardIds.length >= 80 && new Set(cardIds).size === cardIds.length,
    "O baralho precisa de pelo menos 80 cartas únicas.",
  );
  return {
    version: 1,
    code,
    revision: 0,
    phase: "lobby",
    players: [],
    deck: shuffle(cardIds, random),
    discard: [],
    narratorIndex: 0,
    round: 0,
    clue: "",
    submissions: {},
    table: [],
    votes: {},
    result: null,
    target: 30,
    createdAt: now,
  };
}
export function cleanName(name: string): string {
  return name
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 22);
}
export function addPlayer(
  state: GameState,
  id: string,
  name: string,
): GameState {
  const existing = state.players.find((p) => p.id === id);
  if (existing) return setConnected(state, id, true);
  requireRule(
    state.phase === "lobby",
    "A partida já começou. Para retomar seu lugar, use o mesmo navegador em que jogou. Você também pode acompanhar como tela central.",
  );
  requireRule(
    state.players.length < 10,
    "A sala já tem 10 jogadores. Você pode acompanhar como tela central.",
  );
  const cleaned = cleanName(name);
  requireRule(
    cleaned.length >= 2,
    "Escolha um nome com pelo menos 2 caracteres.",
  );
  const next = structuredClone(state);
  const used = new Set(next.players.map((p) => p.color));
  const color = Array.from({ length: COLORS.length }, (_, i) => i).find(
    (i) => !used.has(i),
  )!;
  next.players.push({
    id,
    name: cleaned,
    color,
    score: 0,
    hand: [],
    connected: true,
  });
  next.revision++;
  return next;
}
export function setConnected(
  state: GameState,
  id: string,
  connected: boolean,
): GameState {
  if (!state.players.some((p) => p.id === id && p.connected !== connected))
    return state;
  const next = structuredClone(state);
  next.players.find((p) => p.id === id)!.connected = connected;
  next.revision++;
  return next;
}
const narrator = (s: GameState) => s.players[s.narratorIndex];
function draw(state: GameState, random: Random): number {
  if (!state.deck.length) {
    state.deck = shuffle(state.discard, random);
    state.discard = [];
  }
  requireRule(state.deck.length, "Não há cartas suficientes no baralho.");
  return state.deck.pop()!;
}
function fillHands(state: GameState, random: Random) {
  const target = state.players.length === 3 ? 7 : 6;
  for (const player of state.players)
    while (player.hand.length < target) player.hand.push(draw(state, random));
}
function beginRound(state: GameState, random: Random) {
  delete state.notice;
  state.submissions = {};
  state.table = [];
  state.votes = {};
  state.result = null;
  state.clue = "";
  state.round++;
  state.phase = "clue";
  fillHands(state, random);
}
function takeCards(player: Player, cards: number[]) {
  requireRule(
    new Set(cards).size === cards.length &&
      cards.every((id) => Number.isInteger(id) && player.hand.includes(id)),
    "Escolha apenas cartas da sua mão, sem repetir.",
  );
  player.hand = player.hand.filter((id) => !cards.includes(id));
}
function resolve(state: GameState, now: number) {
  const story = narrator(state);
  const correct = state.table.find((card) => card.ownerId === story.id)!;
  const correctVoters = state.players
    .filter((p) => p.id !== story.id && state.votes[p.id] === correct.slot)
    .map((p) => p.id);
  const outcome =
    correctVoters.length === 0
      ? "none"
      : correctVoters.length === state.players.length - 1
        ? "all"
        : "balanced";
  const awards: Award[] = [];
  const before = Object.fromEntries(state.players.map((p) => [p.id, p.score]));
  if (outcome === "balanced") {
    awards.push({ playerId: story.id, points: 3, reason: "clue" });
    for (const id of correctVoters)
      awards.push({ playerId: id, points: 3, reason: "guess" });
  } else {
    for (const p of state.players)
      if (p.id !== story.id)
        awards.push({ playerId: p.id, points: 2, reason: "all-or-none" });
  }
  for (const p of state.players) {
    if (p.id === story.id) continue;
    const slots = state.table
      .filter((c) => c.ownerId === p.id)
      .map((c) => c.slot);
    const points = Object.values(state.votes).filter((slot) =>
      slots.includes(slot),
    ).length;
    if (points) awards.push({ playerId: p.id, points, reason: "decoy" });
  }
  for (const award of awards)
    state.players.find((p) => p.id === award.playerId)!.score += award.points;
  const groups = new Map<string, Award[]>();
  for (const a of awards) {
    const key = `${a.reason}-${a.points}`;
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const startsAt = now + 1000;
  const spotlightUntil = startsAt + 7500;
  let clock = spotlightUntil + 400;
  const running = { ...before };
  const movements: Movement[] = [];
  for (const group of groups.values()) {
    const { points, reason } = group[0];
    const playerIds = group.map((a) => a.playerId);
    const from = Object.fromEntries(playerIds.map((id) => [id, running[id]]));
    for (const id of playerIds) running[id] += points;
    const duration = 2950 + points * 460;
    movements.push({
      playerIds,
      points,
      reason,
      from,
      to: Object.fromEntries(playerIds.map((id) => [id, running[id]])),
      startsAt: clock,
      duration,
    });
    clock += duration + 450;
  }
  const highest = Math.max(...state.players.map((p) => p.score));
  const winners =
    highest >= state.target
      ? state.players.filter((p) => p.score === highest).map((p) => p.id)
      : [];
  state.result = {
    correctSlot: correct.slot,
    correctCardId: correct.cardId,
    correctVoters,
    outcome,
    awards,
    before,
    movements,
    startsAt,
    spotlightUntil,
    endsAt: clock + 500,
    winners,
  };
  state.phase = "reveal";
}
export function act(
  state: GameState,
  actor: Actor,
  action: Action,
  now = Date.now(),
  random: Random = secureRandom,
): GameState {
  requireRule(
    action && typeof action === "object" && typeof action.type === "string",
    "Ação inválida.",
  );
  const next = structuredClone(state);
  const me = next.players.find((p) => p.id === actor.playerId);
  const story = narrator(next);
  switch (action.type) {
    case "choose-color": {
      requireRule(
        me && next.phase === "lobby",
        "Você só pode escolher sua cor na sala de espera.",
      );
      requireRule(
        Number.isInteger(action.color) &&
          action.color >= 0 &&
          action.color < COLORS.length,
        "Escolha uma cor válida.",
      );
      requireRule(
        !next.players.some((p) => p.id !== me.id && p.color === action.color),
        "Essa cor acabou de ser escolhida. Escolha outra.",
      );
      me.color = action.color;
      break;
    }

    case "start":
      requireRule(
        actor.isOwner && next.phase === "lobby",
        "Só quem criou a sala pode iniciar.",
      );
      requireRule(
        next.players.length >= 3 && next.players.length <= 10,
        "Reúna de 3 a 10 jogadores para começar.",
      );
      requireRule(
        next.players.every((p) => p.connected),
        "Espere os jogadores reconectarem ou retire quem saiu.",
      );
      requireRule(
        new Set(next.players.map((p) => p.color)).size ===
          next.players.length &&
          next.players.every(
            (p) =>
              Number.isInteger(p.color) &&
              p.color >= 0 &&
              p.color < COLORS.length,
          ),
        "Cada jogador precisa de uma cor válida e diferente antes de começar.",
      );
      next.narratorIndex = Math.floor(random() * next.players.length);
      beginRound(next, random);
      break;
    case "clue": {
      requireRule(
        me && next.phase === "clue" && me.id === story?.id,
        "Aguarde a sua vez de dar a pista.",
      );
      requireRule(typeof action.clue === "string", "Escreva a pista.");
      const clue = action.clue.trim().replace(/\s+/g, " ").slice(0, 120);
      requireRule(clue.length >= 1, "Escreva uma pista para sua carta.");
      takeCards(me, [action.cardId]);
      next.submissions[me.id] = [action.cardId];
      next.clue = clue;
      next.phase = "submit";
      break;
    }
    case "submit": {
      requireRule(
        me && next.phase === "submit" && me.id !== story?.id,
        "Agora não é a sua vez de enviar uma carta.",
      );
      requireRule(!next.submissions[me.id], "Suas cartas já foram enviadas.");
      const count = next.players.length === 3 ? 2 : 1;
      requireRule(
        Array.isArray(action.cardIds) && action.cardIds.length === count,
        `Escolha ${count} carta${count > 1 ? "s" : ""}.`,
      );
      takeCards(me, action.cardIds);
      next.submissions[me.id] = [...action.cardIds];
      if (Object.keys(next.submissions).length === next.players.length) {
        next.table = shuffle(
          Object.entries(next.submissions).flatMap(([ownerId, cards]) =>
            cards.map((cardId) => ({ cardId, ownerId })),
          ),
          random,
        ).map((c, i) => ({ ...c, slot: i + 1 }));
        next.phase = "vote";
      }
      break;
    }
    case "vote": {
      requireRule(
        me && next.phase === "vote" && me.id !== story?.id,
        "Agora não é a sua vez de votar.",
      );
      requireRule(
        next.votes[me.id] === undefined,
        "Seu voto já foi confirmado.",
      );
      const card = next.table.find((c) => c.slot === action.slot);
      requireRule(
        card && card.ownerId !== me.id,
        "Você não pode votar na própria carta.",
      );
      next.votes[me.id] = card.slot;
      if (Object.keys(next.votes).length === next.players.length - 1)
        resolve(next, now);
      break;
    }
    case "next":
      requireRule(
        actor.isOwner,
        "Só quem criou a sala pode avançar a história.",
      );
      requireRule(
        actor.isOwner &&
          next.phase === "reveal" &&
          next.result &&
          now >= next.result.endsAt,
        "Espere a revelação e os movimentos terminarem.",
      );
      if (next.result.winners.length) {
        delete next.notice;
        next.phase = "finished";
        break;
      }
      next.discard.push(...Object.values(next.submissions).flat());
      next.narratorIndex = (next.narratorIndex + 1) % next.players.length;
      beginRound(next, random);
      break;
    case "remove": {
      requireRule(
        actor.isOwner,
        "Só quem criou a sala pode retirar jogadores.",
      );
      requireRule(
        action.playerId !== actor.playerId,
        "O organizador precisa permanecer na sala.",
      );
      requireRule(next.phase !== "finished", "A partida já terminou.");
      requireRule(
        next.phase !== "reveal" || (next.result && now >= next.result.endsAt),
        "Espere os movimentos terminarem para retirar alguém.",
      );
      const leaving = next.players.find((p) => p.id === action.playerId);
      requireRule(leaving, "Jogador não encontrado.");
      const nextNarrator = next.players
        .slice(next.narratorIndex + 1)
        .concat(next.players.slice(0, next.narratorIndex + 1))
        .find((p) => p.id !== leaving.id)!;
      const wasLobby = next.phase === "lobby";
      next.discard.push(...leaving.hand);
      next.players = next.players.filter((p) => p.id !== leaving.id);
      if (wasLobby) break;
      // A mesa já pode ter sido vista/votada. Recomeçar evita votos inválidos
      // e permite adaptar 4→3 sem mudar regras no meio de uma rodada.
      const scored = next.phase === "reveal";
      next.discard.push(...Object.values(next.submissions).flat());
      next.submissions = {};
      next.table = [];
      next.votes = {};
      next.result = null;
      next.clue = "";
      next.narratorIndex = next.players.findIndex(
        (p) => p.id === nextNarrator.id,
      );
      const notice = `${leaving.name} saiu. ${scored ? "Os pontos revelados foram mantidos." : "A rodada foi encerrada sem pontos."}`;
      if (next.players.length < 3) {
        next.phase = "finished";
        next.endedEarly = true;
      } else if (scored && next.players.some((p) => p.score >= next.target)) {
        next.phase = "finished";
      } else beginRound(next, random);
      next.notice = notice;
      break;
    }
    case "assist": {
      requireRule(
        actor.isOwner,
        "Só quem criou a sala pode ajudar um jogador.",
      );
      const player = next.players.find((p) => p.id === action.playerId);
      requireRule(
        player && !player.connected,
        "A ajuda é para jogadores desconectados.",
      );
      requireRule(
        hasPendingAssistAction(
          next.phase,
          player.id === story.id,
          next.submissions[player.id] !== undefined,
          next.votes[player.id] !== undefined,
        ),
        "Esse jogador não tem uma ação pendente nesta etapa.",
      );
      if (next.phase === "submit")
        return act(
          state,
          { playerId: player.id, isOwner: false },
          {
            type: "submit",
            cardIds: shuffle(player.hand, random).slice(
              0,
              next.players.length === 3 ? 2 : 1,
            ),
          },
          now,
          random,
        );
      const available = next.table.filter((c) => c.ownerId !== player.id);
      return act(
        state,
        { playerId: player.id, isOwner: false },
        {
          type: "vote",
          slot: available[Math.floor(random() * available.length)].slot,
        },
        now,
        random,
      );
    }
    case "skip-round":
      requireRule(
        actor.isOwner && ["clue", "submit", "vote"].includes(next.phase),
        "Não é possível pular agora.",
      );
      next.discard.push(...Object.values(next.submissions).flat());
      next.narratorIndex = (next.narratorIndex + 1) % next.players.length;
      beginRound(next, random);
      break;
    case "rematch": {
      requireRule(
        actor.isOwner &&
          (next.phase === "finished" ||
            (next.phase === "reveal" &&
              next.result?.winners.length &&
              now >= next.result.endsAt)),
        "Espere o fim da partida.",
      );
      const ids = [
        ...next.deck,
        ...next.discard,
        ...next.players.flatMap((p) => p.hand),
        ...Object.values(next.submissions).flat(),
      ];
      const fresh = createGame(next.code, ids, now, random);
      fresh.players = next.players.map((p) => ({ ...p, score: 0, hand: [] }));
      fresh.revision = next.revision + 1;
      return fresh;
    }
    default:
      throw new RuleError("Ação desconhecida.");
  }
  next.revision++;
  return next;
}
export function project(
  state: GameState,
  actor: Actor,
  now = Date.now(),
): View {
  const me = state.players.find((p) => p.id === actor.playerId);
  const revealed = state.phase === "reveal" || state.phase === "finished";
  return {
    version: 1,
    code: state.code,
    revision: state.revision,
    phase: state.phase,
    endedEarly: state.endedEarly,
    notice: state.notice,
    players: state.players.map(({ hand, ...p }) => ({
      ...p,
      cardCount: hand.length,
      submitted: !!state.submissions[p.id],
      voted: state.votes[p.id] !== undefined,
    })),
    narratorId: narrator(state)?.id ?? null,
    round: state.round,
    clue: state.clue,
    target: state.target,
    table: (["vote", "reveal", "finished"].includes(state.phase)
      ? state.table
      : []
    ).map((c) => ({
      slot: c.slot,
      cardId: c.cardId,
      ...(revealed
        ? {
            ownerId: c.ownerId,
            votes: Object.entries(state.votes)
              .filter(([, slot]) => slot === c.slot)
              .map(([id]) => id),
          }
        : {}),
    })),
    result: revealed ? structuredClone(state.result) : null,
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    me: me
      ? {
          id: me.id,
          hand: [...me.hand],
          ownSlots: state.table
            .filter((c) => c.ownerId === me.id)
            .map((c) => c.slot),
          vote: state.votes[me.id] ?? null,
          submitted: [...(state.submissions[me.id] ?? [])],
        }
      : null,
    isOwner: actor.isOwner,
    serverTime: now,
    selectionCount: state.players.length === 3 ? 2 : 1,
  };
}

/** Posições discretas para cada casa, compartilhadas entre UI e animação. */
export function displayedScore(
  playerId: string,
  score: number,
  result: RoundResult | null,
  now: number,
): number {
  if (!result) return score;
  let shown = result.before[playerId] ?? score;
  for (const move of result.movements) {
    if (!move.playerIds.includes(playerId) || now < move.startsAt) continue;
    const steps = Math.min(
      move.points,
      Math.max(0, Math.floor((now - move.startsAt - 500) / 460) + 1),
    );
    shown = move.from[playerId] + steps;
  }
  return shown;
}
