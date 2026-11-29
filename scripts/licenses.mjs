import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const sections = [];
for (const [folder, pkg] of Object.entries(lock.packages)) {
  if (!folder || pkg.dev || !folder.includes("node_modules/")) continue;
  const meta = JSON.parse(
    await readFile(path.join(folder, "package.json"), "utf8"),
  );
  const files = (await readdir(folder)).filter((f) =>
    /^(licen[cs]e|copying|notice)(\.|$|-)/i.test(f),
  );
  const notices = [];
  for (const file of files) {
    try {
      notices.push(
        `### ${file}\n\n${await readFile(path.join(folder, file), "utf8")}`,
      );
    } catch {}
  }
  if (!notices.length) throw Error(`Aviso de licença ausente: ${meta.name}`);
  sections.push(
    `## ${meta.name} ${meta.version}\n\nLicença declarada: ${meta.license ?? pkg.license ?? "ver arquivos abaixo"}.\n\n${notices.join("\n\n")}`,
  );
}
const text = `# Avisos de terceiros — Dizisso\n\nGerado por \`npm run licenses\` a partir das dependências de produção instaladas pelo lockfile. Preserva os textos de licença fornecidos pelos pacotes. Fontes OFL também têm avisos em public/assets/fonts. Ferramentas de desenvolvimento mantêm suas licenças nos próprios pacotes.\n\n${sections.join("\n\n---\n\n")}\n`;
await writeFile("THIRD_PARTY_NOTICES.md", text);
await mkdir("public/legal", { recursive: true });
await writeFile("public/legal/THIRD_PARTY_NOTICES.txt", text);
for (const [src, dest] of [
  ["LICENSE", "LICENSE.txt"],
  ["PRIVACY.md", "PRIVACY.txt"],
  ["NOTICE.md", "NOTICE.txt"],
])
  await writeFile(`public/legal/${dest}`, await readFile(src));
console.log(
  `Avisos preservados: ${sections.length} pacotes de produção; MIT e privacidade publicados junto do site.`,
);
