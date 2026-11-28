import { describe, expect, it } from "vitest";
import { movementText } from "../../src/components/Board";
import type { Movement, View } from "../../src/engine/types";
const text = (names: string[]) =>
  movementText(
    {
      playerIds: names.map((_, i) => String(i)),
      points: 2,
      reason: "all-or-none",
    } as Movement,
    {
      players: names.map((name, i) => ({ id: String(i), name })),
      result: { outcome: "none" },
    } as View,
  );
describe("Legendas de movimentos", () => {
  it("preserva nomes na frase curta", () =>
    expect(text(["Vinicius", "João"])).toBe(
      "Vinicius e João andam duas casas porque ninguém acertou.",
    ));
  it("troca nove nomes longos pela quantidade de jogadores", () => {
    const result = text(
      Array.from({ length: 9 }, (_, i) => `Participante extenso ${i}`),
    );
    expect(result).toBe("9 jogadores andam duas casas porque ninguém acertou.");
    expect(result.length).toBeLessThanOrEqual(100);
  });
  it("usa o limite da frase inteira: 100 ficam, 101 são resumidos", () => {
    const suffix = " andam duas casas porque ninguém acertou.";
    const base = "A".repeat(100 - suffix.length - 4);
    expect(text([base, "B"])).toHaveLength(100);
    expect(text([base + "A", "B"])).toBe(
      "2 jogadores andam duas casas porque ninguém acertou.",
    );
  });
});
