import { describe, expect, it } from "vitest";
import {
  act,
  addPlayer,
  createGame,
  displayedScore,
  hasPendingAssistAction,
  project,
  RuleError,
  setConnected,
} from "../../src/engine/game";
import type { GameState } from "../../src/engine/types";

const ids = Array.from({ length: 120 }, (_, i) => i + 1);
const rng =
  (seed = 42) =>
  () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
const owner = { playerId: "p0", isOwner: true };
const actor = (playerId: string) => ({ playerId, isOwner: false });

function pendingAssists(state: GameState) {
  const view = project(state, owner);
  return view.players
    .filter(
      (player) =>
        !player.connected &&
        hasPendingAssistAction(
          view.phase,
          player.id === view.narratorId,
          player.submitted,
          player.voted,
        ),
    )
    .map((player) => player.id);
}
function game(count = 5) {
  let state = createGame("ABCD2345", ids, 1000, rng());
  for (let i = 0; i < count; i++)
    state = addPlayer(state, `p${i}`, `Pessoa ${i}`);
  return act(state, owner, { type: "start" }, 1000, () => 0);
}
function readyToVote(count = 5) {
  let state = game(count);
  const narrator = state.players[state.narratorIndex];
  state = act(
    state,
    actor(narrator.id),
    { type: "clue", cardId: narrator.hand[0], clue: "Uma porta para ontem" },
    1100,
  );
  for (const player of state.players)
    if (player.id !== narrator.id)
      state = act(
        state,
        actor(player.id),
        { type: "submit", cardIds: player.hand.slice(0, count === 3 ? 2 : 1) },
        1200,
        rng(player.color),
      );
  return state;
}
function voteScenario(correctCount: number) {
  let state = readyToVote();
  const story = state.players[state.narratorIndex].id;
  const correct = state.table.find((c) => c.ownerId === story)!.slot;
  const players = state.players.filter((p) => p.id !== story);
  for (const [i, player] of players.entries()) {
    const other = state.table.find(
      (c) => c.ownerId !== story && c.ownerId !== player.id,
    )!;
    state = act(
      state,
      actor(player.id),
      { type: "vote", slot: i < correctCount ? correct : other.slot },
      2000,
    );
  }
  return state;
}
function conserved(state: GameState) {
  const all = [
    ...state.deck,
    ...state.discard,
    ...state.players.flatMap((p) => p.hand),
    ...Object.values(state.submissions).flat(),
  ];
  expect(all.length).toBe(120);
  expect(new Set(all).size).toBe(120);
  expect([...all].sort((a, b) => a - b)).toEqual(ids);
}
describe("Regras e privacidade", () => {
  it("oferece ajuda apenas para envio ou voto pendente de jogador desconectado", () => {
    let state = game(4);
    state = setConnected(state, "p1", false);
    expect(pendingAssists(state)).toEqual([]);

    state = act(state, owner, {
      type: "clue",
      cardId: state.players[0].hand[0],
      clue: "Vento",
    });
    state = act(state, actor("p2"), {
      type: "submit",
      cardIds: state.players[2].hand.slice(0, 1),
    });
    for (const id of ["p0", "p2"]) state = setConnected(state, id, false);
    expect(pendingAssists(state)).toEqual(["p1"]);

    state = readyToVote(4);
    const correct = state.table.find((card) => card.ownerId === "p0")!.slot;
    state = act(state, actor("p1"), { type: "vote", slot: correct });
    for (const id of ["p0", "p1", "p2"]) state = setConnected(state, id, false);
    expect(pendingAssists(state)).toEqual(["p2"]);
    state = act(state, owner, { type: "assist", playerId: "p2" });
    expect(state.votes.p2).toBeDefined();
    expect(pendingAssists(state)).toEqual([]);
  });
  it.each([3, 4, 5, 6, 7, 8, 9, 10])(
    "inicia com %i participantes, mãos distintas e cores únicas",
    (count) => {
      const state = game(count);
      expect(state.phase).toBe("clue");
      expect(state.players.length).toBe(count);
      expect(new Set(state.players.map((p) => p.color)).size).toBe(count);
      state.players.forEach((p) =>
        expect(p.hand).toHaveLength(count === 3 ? 7 : 6),
      );
      conserved(state);
    },
  );
  it("recusa início sem autorização, menos de 3, 11ª entrada e entrada tardia", () => {
    let state = createGame("ABCD2345", ids);
    state = addPlayer(state, "p0", "Ana");
    expect(() => act(state, owner, { type: "start" })).toThrow(RuleError);
    state = addPlayer(state, "p1", "Bia");
    state = addPlayer(state, "p2", "Caio");
    expect(() => act(state, actor("p1"), { type: "start" })).toThrow(RuleError);
    expect(() => addPlayer(game(), "p6", "Novo")).toThrow(RuleError);
    for (let i = 3; i < 10; i++)
      state = addPlayer(state, `p${i}`, `Pessoa ${i}`);
    expect(() => addPlayer(state, "p10", "Onze")).toThrow(/10 jogadores/);
  });
  it("não muta o estado anterior nem aceita carta alheia ou repetida", () => {
    const state = game();
    const snapshot = structuredClone(state);
    expect(() =>
      act(state, actor(state.players[0].id), {
        type: "clue",
        cardId: state.players[1].hand[0],
        clue: "Pista",
      }),
    ).toThrow();
    expect(state).toEqual(snapshot);
    let three = game(3);
    three = act(three, actor(three.players[0].id), {
      type: "clue",
      cardId: three.players[0].hand[0],
      clue: "Pista",
    });
    expect(() =>
      act(three, actor("p1"), {
        type: "submit",
        cardIds: [three.players[1].hand[0], three.players[1].hand[0]],
      }),
    ).toThrow();
  });
  it.each([
    ["vazia", ""],
    ["só com espaços", "  \t\n "],
    ["que não é texto", 42],
  ])("não aceita pista %s", (_caso, clue) => {
    const state = game();
    const narrator = state.players[state.narratorIndex];
    expect(() =>
      act(state, actor(narrator.id), {
        type: "clue",
        cardId: narrator.hand[0],
        clue,
      } as never),
    ).toThrow(RuleError);
  });
  it.each([
    ["mantém", "a".repeat(119) + "b"],
    ["trunca", "a".repeat(119) + "bc"],
  ])("%s a pista em até 120 caracteres", (_caso, clue) => {
    const state = game();
    const narrator = state.players[state.narratorIndex];
    const next = act(state, actor(narrator.id), {
      type: "clue",
      cardId: narrator.hand[0],
      clue,
    });

    expect(next.clue).toBe("a".repeat(119) + "b");
    expect(next.phase).toBe("submit");
  });
  it("não expõe mãos alheias, autoria ou votos antes da revelação", () => {
    let state = readyToVote();
    const me = state.players[1];
    const view = project(state, actor(me.id));
    expect(view.me?.hand).toEqual(me.hand);
    expect(view.players.every((p) => !("hand" in p))).toBe(true);
    expect(
      view.table.every((card) => !("ownerId" in card) && !("votes" in card)),
    ).toBe(true);
    expect(view.result).toBeNull();
    expect(project(state, { playerId: null, isOwner: false }).me).toBeNull();
    const slot = state.table.find((c) => c.ownerId !== me.id)!.slot;
    state = act(state, actor(me.id), { type: "vote", slot });
    expect(project(state, actor(me.id)).me?.vote).toBe(slot);
    expect(project(state, actor("p2")).me?.vote).toBeNull();
    expect(
      project(state, { playerId: null, isOwner: true }).table.every(
        (c) => c.votes === undefined,
      ),
    ).toBe(true);
  });
  it("impede voto em si mesmo, voto do narrador e voto duplicado", () => {
    let state = readyToVote();
    const story = state.players[0];
    const player = state.players[1];
    expect(() =>
      act(state, actor(story.id), { type: "vote", slot: 1 }),
    ).toThrow();
    expect(() =>
      act(state, actor(player.id), {
        type: "vote",
        slot: state.table.find((c) => c.ownerId === player.id)!.slot,
      }),
    ).toThrow();
    state = act(state, actor(player.id), {
      type: "vote",
      slot: state.table.find((c) => c.ownerId === story.id)!.slot,
    });
    expect(() =>
      act(state, actor(player.id), { type: "vote", slot: 1 }),
    ).toThrow();
  });
  it("embaralha/numeriza a mesa uma vez e mantém a ordem em todos os aparelhos", () => {
    const state = readyToVote(10);
    expect(state.table.map((c) => c.slot)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    const reference = project(state, actor("p0")).table.map((c) => [
      c.slot,
      c.cardId,
    ]);
    for (const p of state.players)
      expect(
        project(state, actor(p.id)).table.map((c) => [c.slot, c.cardId]),
      ).toEqual(reference);
    expect(state.table.map((c) => c.ownerId)).not.toEqual(
      state.players.map((p) => p.id),
    );
  });
  it("três jogadores têm cinco cartas na mesa e reposição de duas cartas", () => {
    const state = readyToVote(3);
    expect(state.table).toHaveLength(5);
    expect(state.players.map((p) => p.hand.length)).toEqual([6, 5, 5]);
    conserved(state);
  });
});
describe("Pontuação e apresentação", () => {
  it.each([0, 1])(
    "com três pessoas, a carta %i da mesma mão pode dar bônus",
    (index) => {
      let state = readyToVote(3);
      const correct = state.table.find((card) => card.ownerId === "p0")!.slot;
      const decoys = state.table.filter((card) => card.ownerId === "p1");
      expect(decoys).toHaveLength(2);

      state = act(state, actor("p1"), { type: "vote", slot: correct }, 2000);
      state = act(
        state,
        actor("p2"),
        { type: "vote", slot: decoys[index].slot },
        2000,
      );

      expect(state.phase).toBe("reveal");
      expect(state.result?.outcome).toBe("balanced");
      expect(
        state.result?.awards.filter((award) => award.reason === "decoy"),
      ).toEqual([{ playerId: "p1", points: 1, reason: "decoy" }]);
      expect(state.players.map((player) => player.score)).toEqual([3, 4, 0]);
      conserved(state);
    },
  );

  it("alguns acertam: narrador e acertos ganham 3, bônus são independentes", () => {
    const state = voteScenario(2);
    expect(state.result?.outcome).toBe("balanced");
    expect(state.result?.awards.filter((a) => a.reason === "clue")).toEqual([
      { playerId: "p0", points: 3, reason: "clue" },
    ]);
    expect(
      state.result?.awards.filter((a) => a.reason === "guess"),
    ).toHaveLength(2);
    expect(
      state.result?.awards
        .filter((a) => a.reason === "decoy")
        .reduce((s, a) => s + a.points, 0),
    ).toBe(2);
    expect(state.players.reduce((s, p) => s + p.score, 0)).toBe(11);
  });
  it("todos acertam: só os demais ganham 2 e nenhum bônus de narrador", () => {
    const state = voteScenario(4);
    expect(state.result?.outcome).toBe("all");
    expect(state.players.map((p) => p.score)).toEqual([0, 2, 2, 2, 2]);
  });
  it("ninguém acerta: demais ganham 2 mais os votos nas próprias cartas", () => {
    const state = voteScenario(0);
    expect(state.result?.outcome).toBe("none");
    expect(state.players[0].score).toBe(0);
    expect(
      state.result?.awards.filter((a) => a.reason === "all-or-none"),
    ).toHaveLength(4);
    expect(state.players.reduce((s, p) => s + p.score, 0)).toBe(12);
  });
  it("agrupa a mesma ação e mantém os grupos sequenciais, um passo por casa", () => {
    const state = voteScenario(2);
    const result = state.result!;
    expect(result.startsAt).toBe(3000);
    expect(result.spotlightUntil - result.startsAt).toBe(7500);
    const guesses = result.movements.find((m) => m.reason === "guess")!;
    expect(guesses.playerIds).toHaveLength(2);
    for (let i = 1; i < result.movements.length; i++)
      expect(result.movements[i].startsAt).toBeGreaterThan(
        result.movements[i - 1].startsAt + result.movements[i - 1].duration,
      );
    expect(
      displayedScore("p1", state.players[1].score, result, result.startsAt),
    ).toBe(0);
    expect(
      displayedScore(
        "p1",
        state.players[1].score,
        result,
        guesses.startsAt + 501,
      ),
    ).toBe(1);
    expect(
      displayedScore(
        "p1",
        state.players[1].score,
        result,
        guesses.startsAt + 962,
      ),
    ).toBe(2);
    expect(
      displayedScore("p1", state.players[1].score, result, result.endsAt),
    ).toBe(state.players[1].score);
    expect(() =>
      act(state, owner, { type: "next" }, result.endsAt - 1),
    ).toThrow();
  });
  it("final só após a apuração, aceita empate e reinicia no lobby sem perder pessoas", () => {
    let state = readyToVote();
    state.players.forEach((p) => (p.score = 29));
    const correct = state.table.find((c) => c.ownerId === "p0")!.slot;
    for (const p of state.players.filter((p) => p.id !== "p0"))
      state = act(state, actor(p.id), { type: "vote", slot: correct }, 10000);
    expect(state.phase).toBe("reveal");
    expect(state.result?.winners).toEqual(["p1", "p2", "p3", "p4"]);
    state = act(state, owner, { type: "next" }, state.result!.endsAt + 1);
    expect(state.phase).toBe("finished");
    state = act(state, owner, { type: "rematch" }, Date.now());
    expect(state.phase).toBe("lobby");
    expect(state.players).toHaveLength(5);
    expect(
      state.players.every((p) => p.score === 0 && p.hand.length === 0),
    ).toBe(true);
    conserved(state);
  });
  it("permite revanche após a revelação e preserva quem está desconectado", () => {
    let state = readyToVote();
    state.players.forEach((p) => (p.score = 29));
    const narrator = state.players[state.narratorIndex].id;
    const correct = state.table.find((c) => c.ownerId === narrator)!.slot;
    for (const p of state.players.filter((p) => p.id !== narrator))
      state = act(state, actor(p.id), { type: "vote", slot: correct }, 10000);

    expect(state.phase).toBe("reveal");
    const { endsAt, winners } = state.result!;
    expect(winners).not.toHaveLength(0);
    state = setConnected(state, "p2", false);
    expect(() => act(state, owner, { type: "rematch" }, endsAt - 1)).toThrow(
      RuleError,
    );

    const next = act(state, owner, { type: "rematch" }, endsAt, rng());
    expect(next.phase).toBe("lobby");
    expect(next.result).toBeNull();
    expect(next.players).toEqual(
      state.players.map((p) => ({ ...p, score: 0, hand: [] })),
    );
    expect(next.players.find((p) => p.id === "p2")!.connected).toBe(false);
    conserved(next);
  });
});
describe("Reciclagem e desconexões", () => {
  it.each([3, 10])(
    "conserva as 120 cartas em 80 rodadas com %i pessoas e recicla o descarte",
    (count) => {
      let state = game(count);
      state.target = 10000;
      const random = rng(913);
      let recycled = false;
      for (let turn = 0; turn < 80; turn++) {
        const story = state.players[state.narratorIndex];
        state = act(
          state,
          actor(story.id),
          { type: "clue", cardId: story.hand[0], clue: `Pista ${turn}` },
          1000,
          random,
        );
        for (const p of state.players.filter((p) => p.id !== story.id))
          state = act(
            state,
            actor(p.id),
            { type: "submit", cardIds: p.hand.slice(0, count === 3 ? 2 : 1) },
            1000,
            random,
          );
        const correct = state.table.find((c) => c.ownerId === story.id)!.slot;
        for (const p of state.players.filter((p) => p.id !== story.id))
          state = act(
            state,
            actor(p.id),
            { type: "vote", slot: correct },
            1000,
            random,
          );
        conserved(state);
        const before = state.deck.length;
        state = act(
          state,
          owner,
          { type: "next" },
          state.result!.endsAt + 1,
          random,
        );
        conserved(state);
        if (state.deck.length > before) recycled = true;
      }
      expect(recycled).toBe(true);
    },
  );
  it("ajuda só desconectado, sem autorizar outro jogador a agir por ele", () => {
    let state = game();
    state = act(state, actor("p0"), {
      type: "clue",
      cardId: state.players[0].hand[0],
      clue: "Pista",
    });
    expect(() =>
      act(state, owner, { type: "assist", playerId: "p1" }),
    ).toThrow();
    state = setConnected(state, "p1", false);
    expect(() =>
      act(state, actor("p2"), { type: "assist", playerId: "p1" }),
    ).toThrow();
    state = act(state, owner, { type: "assist", playerId: "p1" });
    expect(state.submissions.p1).toHaveLength(1);
    conserved(state);
  });
  it("pular rodada descarta só enviadas, preserva pontos e passa a vez", () => {
    let state = game();
    state = act(state, actor("p0"), {
      type: "clue",
      cardId: state.players[0].hand[0],
      clue: "Pista",
    });
    state = act(state, actor("p1"), {
      type: "submit",
      cardIds: [state.players[1].hand[0]],
    });
    state = act(state, owner, { type: "skip-round" });
    expect(state.phase).toBe("clue");
    expect(state.narratorIndex).toBe(1);
    expect(state.round).toBe(2);
    expect(state.players.every((p) => p.score === 0)).toBe(true);
    conserved(state);
  });
  it("a ajuda envia duas cartas distintas de uma mão com três jogadores", () => {
    let state = game(3);
    state = act(state, owner, {
      type: "clue",
      cardId: state.players[0].hand[0],
      clue: "Mar",
    });
    const hand = [...state.players[1].hand];
    state = setConnected(state, "p1", false);

    state = act(state, owner, { type: "assist", playerId: "p1" }, 1500, rng());

    const submitted = state.submissions.p1;
    expect(new Set(submitted).size).toBe(2);
    expect(submitted.every((card) => hand.includes(card))).toBe(true);
    expect(state.players[1].hand).toHaveLength(hand.length - 2);
    conserved(state);
  });
  it.each([0, 1])(
    "a ajuda na votação não escolhe a carta %i do jogador desconectado",
    (index) => {
      let state = setConnected(readyToVote(3), "p1", false);
      const ownIndexes = state.table.flatMap((card, slot) =>
        card.ownerId === "p1" ? [slot] : [],
      );
      expect(ownIndexes).toHaveLength(2);
      const drawOwn = () => (ownIndexes[index] + 0.5) / state.table.length;

      state = act(
        state,
        owner,
        { type: "assist", playerId: "p1" },
        1500,
        drawOwn,
      );

      const voted = state.table.find((card) => card.slot === state.votes.p1);
      expect(voted).toBeDefined();
      expect(voted!.ownerId).not.toBe("p1");
      expect(state.phase).toBe("vote");
    },
  );
  it("pula após o primeiro voto sem pontuar nem carregar votos para outra rodada", () => {
    let state = readyToVote(3);
    const correct = state.table.find((card) => card.ownerId === "p0")!.slot;
    state.players[1].score = 7;
    state = act(state, actor("p1"), { type: "vote", slot: correct }, 1800);
    expect(state.votes.p1).toBe(correct);
    const cards = state.table.map((card) => card.cardId);

    const skipped = act(state, owner, { type: "skip-round" }, 1900, rng());

    expect(skipped.round).toBe(state.round + 1);
    expect(skipped.players.map((player) => player.score)).toEqual([0, 7, 0]);
    expect(skipped.discard).toEqual(expect.arrayContaining(cards));
    expect(skipped.votes).toEqual({});
    expect(skipped.result).toBeNull();
    expect(skipped.phase).toBe("clue");
    conserved(skipped);
  });
});

describe("Ritmo e saída de participantes", () => {
  it("só o organizador avança, mesmo após os movimentos", () => {
    const state = voteScenario(2);
    expect(() =>
      act(state, actor("p1"), { type: "next" }, state.result!.endsAt + 1),
    ).toThrow(RuleError);
    expect(
      act(state, owner, { type: "next" }, state.result!.endsAt + 1).phase,
    ).toBe("clue");
    expect(
      state.result!.movements.every(
        (m) => m.duration === 2950 + m.points * 460,
      ),
    ).toBe(true);
  });
  it.each(["clue", "submit", "vote"])(
    "retira jogador em %s, preserva cartas e adapta 4 para 3",
    (phase) => {
      let state = phase === "vote" ? readyToVote(4) : game(4);
      if (phase === "submit")
        state = act(state, actor("p0"), {
          type: "clue",
          cardId: state.players[0].hand[0],
          clue: "Teste",
        });
      state = act(state, owner, { type: "remove", playerId: "p2" });
      expect(state.players).toHaveLength(3);
      expect(state.phase).toBe("clue");
      expect(state.players.every((p) => p.hand.length === 7)).toBe(true);
      expect(state.players[state.narratorIndex].id).toBe("p1");
      expect(state.table).toEqual([]);
      expect(state.votes).toEqual({});
      expect(state.players.every((p) => p.score === 0)).toBe(true);
      expect(project(state, actor("p2")).me).toBeNull();
      conserved(state);
    },
  );
  it("retira narrador e continua na ordem correta", () => {
    let state = readyToVote(5);
    state.narratorIndex = 2;
    state = act(state, owner, { type: "remove", playerId: "p2" });
    expect(state.players[state.narratorIndex].id).toBe("p3");
    conserved(state);
  });
  it("mostra o aviso na rodada reiniciada e o limpa ao pular", () => {
    const removed = act(game(5), owner, { type: "remove", playerId: "p2" });
    expect(project(removed, actor("p1")).notice).toContain("Pessoa 2 saiu.");
    expect(removed.round).toBe(2);

    const next = act(removed, owner, { type: "skip-round" });
    expect(next.round).toBe(3);
    expect(project(next, actor("p1")).notice).toBeUndefined();
    expect(removed.notice).toContain("Pessoa 2 saiu.");
  });
  it.each([false, true])(
    "limpa o aviso ao avançar da revelação (final: %s)",
    (finished) => {
      const state = voteScenario(2);
      state.notice = "Uma pessoa saiu na rodada anterior.";
      if (finished) {
        const winner = state.players[0];
        winner.score = state.target;
        state.result!.winners = [winner.id];
      }

      const next = act(
        state,
        owner,
        { type: "next" },
        state.result!.endsAt + 1,
      );
      expect(next.phase).toBe(finished ? "finished" : "clue");
      expect(next.notice).toBeUndefined();
    },
  );
  it("não permite convidado retirar nem host retirar a si próprio", () => {
    expect(() =>
      act(game(), actor("p1"), { type: "remove", playerId: "p2" }),
    ).toThrow(RuleError);
    expect(() =>
      act(game(), owner, { type: "remove", playerId: "p0" }),
    ).toThrow(RuleError);
  });
  it("encerra sem vencedor com duas pessoas e permite voltar à sala", () => {
    let state = act(readyToVote(3), owner, { type: "remove", playerId: "p2" });
    expect(state.phase).toBe("finished");
    expect(state.endedEarly).toBe(true);
    expect(state.result).toBeNull();
    conserved(state);
    state = act(state, owner, { type: "rematch" });
    expect(state.phase).toBe("lobby");
    expect(state.endedEarly).toBeUndefined();
    expect(() => act(state, owner, { type: "start" })).toThrow(RuleError);
    conserved(state);
  });
  it("espera animação e mantém pontos ao retirar depois da revelação", () => {
    const state = voteScenario(2);
    expect(() =>
      act(
        state,
        owner,
        { type: "remove", playerId: "p2" },
        state.result!.endsAt - 1,
      ),
    ).toThrow(RuleError);
    const next = act(
      state,
      owner,
      { type: "remove", playerId: "p2" },
      state.result!.endsAt + 1,
    );
    next.players.forEach((p) =>
      expect(p.score).toBe(state.players.find((x) => x.id === p.id)!.score),
    );
    expect(next.phase).toBe("clue");
    conserved(next);
  });
});

describe("Escolha de cor no lobby", () => {
  const lobby = (count = 3) => {
    let s = createGame("ABCD2345", ids);
    for (let i = 0; i < count; i++) s = addPlayer(s, `p${i}`, `Pessoa ${i}`);
    return s;
  };
  it.each([
    ["p1", "p2"],
    ["p2", "p1"],
  ])(
    "resolve concorrência na ordem %s → %s sem cores repetidas",
    (first, second) => {
      let state = lobby();
      const previous = state.players.find((p) => p.id === second)!.color;
      state = act(state, actor(first), { type: "choose-color", color: 10 });
      expect(() =>
        act(state, actor(second), { type: "choose-color", color: 10 }),
      ).toThrow("Essa cor acabou de ser escolhida");
      expect(state.players.find((p) => p.id === second)!.color).toBe(previous);
      expect(new Set(state.players.map((p) => p.color)).size).toBe(3);
    },
  );
  it("libera a cor anterior, permite mudar com dez pessoas e reserva desconectados", () => {
    let state = lobby(10);
    state = act(state, owner, { type: "choose-color", color: 11 });
    state = act(state, actor("p1"), { type: "choose-color", color: 0 });
    state = setConnected(state, "p0", false);
    expect(() =>
      act(state, actor("p2"), { type: "choose-color", color: 11 }),
    ).toThrow(RuleError);
    state = act(state, owner, { type: "remove", playerId: "p1" });
    state = act(state, actor("p2"), { type: "choose-color", color: 0 });
    state = addPlayer(state, "new", "Novo");
    expect(new Set(state.players.map((p) => p.color)).size).toBe(10);
  });
  it.each([-1, 12, 1.5, NaN, Infinity, "10", undefined])(
    "rejeita cor inválida %s",
    (color) => {
      expect(() =>
        act(lobby(), actor("p1"), { type: "choose-color", color } as never),
      ).toThrow(RuleError);
    },
  );
  it("não aceita central e bloqueia alterações depois de começar", () => {
    expect(() =>
      act(
        lobby(),
        { playerId: null, isOwner: true },
        { type: "choose-color", color: 10 },
      ),
    ).toThrow(RuleError);
    expect(() =>
      act(game(), owner, { type: "choose-color", color: 10 }),
    ).toThrow(RuleError);
  });
  it("só altera a cor do ator e preserva as escolhas na revanche", () => {
    let state = act(lobby(), actor("p1"), {
      type: "choose-color",
      color: 10,
      playerId: "p0",
    } as never);
    expect(state.players[0].color).toBe(0);
    expect(state.players[1].color).toBe(10);
    state = act(state, owner, { type: "start" });
    state = act(state, owner, { type: "remove", playerId: "p2" });
    state = act(state, owner, { type: "rematch" });
    expect(state.players[1].color).toBe(10);
  });
  it("não inicia um snapshot com cores duplicadas", () => {
    const state = lobby();
    state.players[1].color = state.players[0].color;
    expect(() => act(state, owner, { type: "start" })).toThrow(RuleError);
  });
});
