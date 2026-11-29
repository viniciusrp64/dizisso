import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const temporary: string[] = [];
const script = path.resolve("scripts/import-cards.mjs");
const original = JSON.stringify({
  version: 1,
  provisional: true,
  cards: Array.from({ length: 120 }, (_, i) => ({ id: i + 1 })),
});
afterEach(async () => {
  for (const folder of temporary.splice(0))
    await rm(folder, { recursive: true, force: true });
});
async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "dizisso-import-"));
  temporary.push(root);
  const source = path.join(root, "artista");
  const target = path.join(root, "public/assets/cards");
  await mkdir(source);
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, "manifest.json"), original);
  return {
    root,
    source,
    target,
    run: () =>
      execFileSync(process.execPath, [script, source], {
        cwd: root,
        stdio: "pipe",
      }),
  };
}
async function image(file: string, width = 400, height = 600) {
  await sharp({ create: { width, height, channels: 3, background: "#123a40" } })
    .png()
    .toFile(file);
}
describe("Importação das cartas externas", () => {
  it("importa lote parcial, preserva IDs e descrições e gera WebP utilizável", async () => {
    const f = await fixture();
    await image(path.join(f.source, "carta-001.png"));
    await image(path.join(f.source, "carta-002.png"));
    await writeFile(
      path.join(f.source, "manifest.json"),
      JSON.stringify([
        {
          id: "carta-001",
          file: "carta-001.png",
          description: "Uma imagem de teste",
        },
      ]),
    );
    f.run();
    const result = JSON.parse(
      await readFile(path.join(f.target, "manifest.json"), "utf8"),
    );
    expect(result.cards).toHaveLength(120);
    expect(result.provisional).toBe(true);
    expect(result.cards[0]).toEqual({
      id: 1,
      file: "carta-001.webp",
      description: "Uma imagem de teste",
    });
    expect(result.cards[2]).toEqual({ id: 3 });
    const meta = await sharp(path.join(f.target, "carta-001.webp")).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(400);
    expect(meta.height).toBe(600);
  });
  it("recusa o lote inteiro quando uma imagem tem formato incompatível, sem alterar o baralho", async () => {
    const f = await fixture();
    await image(path.join(f.source, "carta-001.png"));
    await image(path.join(f.source, "carta-002.png"), 600, 400);
    expect(f.run).toThrow();
    expect(await readFile(path.join(f.target, "manifest.json"), "utf8")).toBe(
      original,
    );
    expect(await readdir(f.target)).toEqual(["manifest.json"]);
  });
  it("recusa duas imagens do mesmo ID antes de substituir arquivos", async () => {
    const f = await fixture();
    await image(path.join(f.source, "carta-001.png"));
    await image(path.join(f.source, "carta-001.jpg"));
    expect(f.run).toThrow();
    expect(await readdir(f.target)).toEqual(["manifest.json"]);
  });
});
