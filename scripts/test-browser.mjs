import { chromium, expect } from "@playwright/test";
import { checkModalDismissal } from "./test-modal.mjs";
import { Aedes } from "aedes";
import { WebSocketServer, createWebSocketStream } from "ws";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile, access } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

process.chdir(path.resolve(fileURLToPath(new URL("..", import.meta.url))));
await mkdir(".test-out", { recursive: true });
const results = {
  scenarios: [],
  errors: [],
  cspUnexpected: [],
  network: { webrtcDisabled: true, plaintextLeaks: 0 },
  screens: [],
};
const servers = [],
  brokers = [],
  websockets = [],
  contexts = [];
let browser;
let holdColorPackets = false;
let relayOutage = false;
const deferredColorPackets = [];
const racingClients = new Set(),
  arrivedRacers = new Set();
const listen = (server) =>
  new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve(server.address().port)),
  );
const broker = async () => {
  const aedes = await Aedes.createBroker({ heartbeatInterval: 60000 });
  brokers.push(aedes);
  const http = createServer();
  servers.push(http);
  const wss = new WebSocketServer({ server: http, path: "/mqtt" });
  websockets.push(wss);
  wss.on("connection", (ws) => {
    if (relayOutage) {
      ws.close(1013, "Local recovery test");
      return;
    }
    const send = ws.send.bind(ws);
    ws.send = (...args) => {
      if (holdColorPackets) deferredColorPackets.push(() => send(...args));
      else send(...args);
    };
    aedes.handle(createWebSocketStream(ws));
  });
  aedes.on("publish", (packet) => {
    if (!packet.topic.startsWith("entrelinhas/")) return; // Stable wire namespace; see src/network/compat.ts.
    if (holdColorPackets && packet.topic.includes("/up/")) {
      const id = packet.topic.split("/").at(-1);
      if (racingClients.has(id)) arrivedRacers.add(id);
    }
    const raw = packet.payload.toString();
    if (
      raw.includes("Pessoa ") ||
      raw.includes("Era uma vez") ||
      raw.includes('"hand"') ||
      raw.includes('"vote"')
    )
      results.network.plaintextLeaks++;
  });
  const port = await listen(http);
  return `ws://127.0.0.1:${port}/mqtt`;
};
const screenshot = async (page, name) => {
  await page.screenshot({ path: `.test-out/${name}.png`, fullPage: true });
  results.screens.push(name);
};
const noOverflow = async (page, label) => {
  const dims = await page.evaluate(() => ({
    width: innerWidth,
    body: document.documentElement.scrollWidth,
    offenders: [...document.querySelectorAll("*")]
      .filter(
        (el) =>
          el.getBoundingClientRect().right > innerWidth + 1 &&
          getComputedStyle(el).position === "absolute",
      )
      .slice(0, 6)
      .map((el) => el.className),
  }));
  if (dims.body > dims.width + 1)
    console.log("Excesso horizontal:", label, dims);
  expect(
    dims.body,
    `${label}: sem transbordamento horizontal`,
  ).toBeLessThanOrEqual(dims.width + 1);
};
const contrastRatio = (first, second) => {
  const luminance = (color) => {
    const channels = color
      .match(/\d+(?:\.\d+)?/g)
      .slice(0, 3)
      .map(Number);
    const [red, green, blue] = channels.map((value) => {
      const channel = value / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const values = [luminance(first), luminance(second)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
};
const centralFits = async (page, label) => {
  for (const viewport of [
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(viewport);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await noOverflow(page, label);
    const height = await page.evaluate(() => ({
      page: document.documentElement.scrollHeight,
      screen: innerHeight,
    }));
    expect(
      height.page,
      `${label} ${viewport.width}: TV inteira sem rolagem`,
    ).toBeLessThanOrEqual(height.screen + 1);
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
};
try {
  const live = process.env.E2E_LIVE === "1";
  const relays = live ? [] : await Promise.all([broker(), broker()]);
  const staticServer = createServer(async (req, res) => {
    const requestUrl = new URL(req.url, "http://localhost");
    let requested = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    ).replace(/^\/(?:dizisso|entrelinhas)\//, "/");
    if (requested === "/" || requested.endsWith("/")) requested += "index.html";
    const file = path.resolve("dist", "." + requested);
    if (!file.startsWith(path.resolve("dist") + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      let data = await readFile(file);
      const ext = path.extname(file);
      if (
        ext === ".html" &&
        !live &&
        requestUrl.searchParams.get("policy") !== "production"
      ) {
        const html = data.toString();
        const meta = html.match(
          /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/,
        );
        if (!meta || meta[1].includes("ws://"))
          throw new Error("Build sem CSP de produção válida");
        // Test-only substitution; the deployed artifact never allows loopback WS.
        const localPolicy = meta[1]
          .replaceAll("&#39;", "'")
          .replaceAll("&amp;", "&")
          .replace(
            /connect-src[^;]*/,
            `connect-src 'self' ${relays.join(" ")}`,
          );
        data = Buffer.from(html.replace(meta[1], localPolicy));
      }
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html; charset=utf-8",
          ".js": "application/javascript",
          ".css": "text/css",
          ".json": "application/json",
          ".svg": "image/svg+xml",
          ".webp": "image/webp",
          ".png": "image/png",
          ".woff2": "font/woff2",
          ".woff": "font/woff",
        }[ext] ?? "application/octet-stream",
      );
      res.writeHead(200).end(data);
    } catch {
      res.writeHead(404).end("Not found");
    }
  });
  servers.push(staticServer);
  const port = await listen(staticServer);
  const local =
    process.env.BASE_URL ??
    `http://127.0.0.1:${port}/${process.env.GITHUB_ACTIONS ? (process.env.GITHUB_REPOSITORY?.split("/").at(-1) ?? "dizisso") : "dizisso"}/`;
  const url = (code = "", screen = false) =>
    `${local}?${live ? "" : `relay=${encodeURIComponent(relays.join(","))}&`}${code ? `sala=${code}` : ""}${screen ? "&screen=1" : ""}`;
  const existing = path.join(
    os.homedir(),
    ".cache/ms-playwright/chromium-1194/chrome-linux/chrome",
  );
  const executablePath =
    process.env.CHROMIUM_PATH || (existsSync(existing) ? existing : undefined);
  const localLibs = path.join(
    os.homedir(),
    ".cache/chrome-libs/root/usr/lib/x86_64-linux-gnu",
  );
  const env = { ...process.env };
  if (existsSync(localLibs)) {
    env.LD_LIBRARY_PATH = [localLibs, env.LD_LIBRARY_PATH]
      .filter(Boolean)
      .join(":");
    env.FONTCONFIG_FILE = path.join(
      os.homedir(),
      ".cache/chrome-libs/fc/fonts.conf",
    );
  }
  browser = await chromium.launch({
    executablePath,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    env,
  });
  const page = async (width = 390, height = 844, expectedCsp = false) => {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    contexts.push(context);
    await context.exposeBinding("fixtureCspReport", (_source, directive) => {
      if (!expectedCsp) results.cspUnexpected.push(directive);
    });
    await context.addInitScript(() => {
      window.fixtureCsp = [];
      document.addEventListener("securitypolicyviolation", (event) => {
        window.fixtureCsp.push(event.effectiveDirective);
        void window.fixtureCspReport(event.effectiveDirective).catch(() => {});
      });
      Object.defineProperty(window, "RTCPeerConnection", {
        value: undefined,
        configurable: true,
      });
    });
    const p = await context.newPage();
    p.on("pageerror", (error) => results.errors.push(error.message));
    return p;
  };
  if (!live) {
    const toastPage = await page();
    await toastPage.addInitScript(() => {
      window.fixtureClipboard = { count: 0, fail: false };
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async writeText() {
            window.fixtureClipboard.count++;
            if (window.fixtureClipboard.fail)
              throw new Error("Cópia bloqueada");
          },
        },
      });
    });
    await toastPage.goto(url());
    await toastPage.getByLabel("Seu nome").fill("Teste de avisos");
    await toastPage
      .getByRole("button", { name: "Criar sala e convidar" })
      .click();
    await expect(toastPage.getByTestId("lobby-player")).toHaveCount(1);
    await toastPage.clock.install();
    const copyInvite = toastPage.getByRole("button", {
      name: "Copiar convite da sala",
    });
    const toast = toastPage.locator(".toast[role=status]");

    await copyInvite.click();
    await expect(toast).toContainText("Convite copiado");
    await toastPage.clock.fastForward(3000);
    await copyInvite.click();
    await expect
      .poll(() => toastPage.evaluate(() => window.fixtureClipboard.count))
      .toBe(2);
    await toastPage.clock.fastForward(600);
    await expect(toast).toContainText("Convite copiado", { timeout: 1000 });
    await toastPage.clock.fastForward(3000);
    await expect(toast).toHaveCount(0);

    await toastPage.evaluate(() => {
      window.fixtureClipboard.fail = true;
    });
    await copyInvite.click();
    await expect(toast).toContainText("Copie:");
    await toastPage.clock.fastForward(4000);
    await expect(toast).toContainText("Copie:");
    await toastPage.clock.fastForward(4100);
    await expect(toast).toHaveCount(0);
    results.scenarios.push(
      "Avisos: novo prazo ao copiar novamente e expiração da cópia manual",
    );
    await toastPage.context().close();
  }
  if (!live) {
    const policy = await page(390, 844, true);
    const address = new URL(url());
    address.searchParams.set("policy", "production");
    await policy.goto(address.href);
    await expect(
      policy.getByRole("heading", { name: /Uma pista/ }),
    ).toBeVisible();
    expect(
      await policy
        .locator('meta[http-equiv="Content-Security-Policy"]')
        .getAttribute("content"),
    ).not.toContain("ws://");
    await policy.evaluate((relay) => {
      const script = document.createElement("script");
      script.textContent = "window.fixtureInlineExecuted = true";
      document.head.append(script);
      const img = new Image();
      img.src = "https://example.invalid/csp-fixture.png";
      document.body.append(img);
      void fetch("https://example.invalid/csp-fixture").catch(() => {});
      try {
        new WebSocket(relay);
      } catch {
        /* A block is expected. */
      }
    }, relays[0]);
    await expect
      .poll(() => policy.evaluate(() => window.fixtureCsp))
      .toEqual(
        expect.arrayContaining(["script-src-elem", "img-src", "connect-src"]),
      );
    expect(
      await policy.evaluate(() => window.fixtureInlineExecuted),
    ).toBeUndefined();
    await policy.evaluate(() => document.fonts.ready);
    expect(
      await policy.evaluate(() => document.fonts.check('400 16px "DM Sans"')),
    ).toBe(true);
    results.network.productionPolicyBlocksVerified = true;
    await policy.context().close();
  }
  const migration = await page();
  await migration.addInitScript(() => {
    if (!localStorage.getItem("fixture.seeded")) {
      localStorage.setItem(
        "entrelinhas.session.v1",
        JSON.stringify({
          code: "ABCD2345",
          role: "player",
          playerId: "00000000-0000-4000-8000-000000000001",
          token: "00000000-0000-4000-8000-000000000002",
          name: "Migração",
          clientId: "00000000-0000-4000-8000-000000000003",
        }),
      );
      localStorage.setItem("fixture.seeded", "true");
    }
  });
  await migration.goto(url());
  await expect(
    migration.getByRole("button", { name: /Sua história continua/ }),
  ).toBeVisible();
  expect(
    await migration.evaluate(
      () => JSON.parse(localStorage.getItem("dizisso.session.v1")).name,
    ),
  ).toBe("Migração");
  await migration.evaluate(() => localStorage.removeItem("dizisso.session.v1"));
  await migration.reload();
  await expect(
    migration.getByRole("button", { name: /Sua história continua/ }),
  ).toHaveCount(0);
  await migration.context().close();
  if (!live) {
    const privacy = await page(390, 844);
    await privacy.addInitScript(() => {
      if (localStorage.getItem("fixture.expiry")) return;
      const retention = {
        createdAt: Date.now() - 8 * 86400_000,
        lastUsedAt: Date.now() - 8 * 86400_000,
      };
      const session = {
        code: "ABCD2345",
        role: "player",
        name: "Ensaio",
        clientId: crypto.randomUUID(),
        playerId: null,
        token: "",
        retention,
      };
      localStorage.setItem("dizisso.session.v1", JSON.stringify(session));
      localStorage.setItem("entrelinhas.session.v1", JSON.stringify(session));
      localStorage.setItem("outro.projeto.fixture", "preservado");
      localStorage.setItem("fixture.expiry", "true");
    });
    await privacy.goto(url());
    await expect(
      privacy.getByRole("button", { name: /Sua história continua/ }),
    ).toHaveCount(0);
    expect(
      await privacy.evaluate(() =>
        localStorage.getItem("entrelinhas.session.v1"),
      ),
    ).toBeNull();
    const otherTab = await privacy.context().newPage();
    otherTab.on("pageerror", (error) => results.errors.push(error.message));
    await otherTab.goto(url());
    await otherTab.getByLabel("Seu nome").fill("Ensaio local");
    await otherTab
      .getByRole("button", { name: "Criar sala e convidar" })
      .click();
    await expect(otherTab.getByTestId("lobby-player")).toHaveCount(1);
    const waitingTab = await privacy.context().newPage();
    waitingTab.on("pageerror", (error) => results.errors.push(error.message));
    await waitingTab.goto(url());
    await expect(
      waitingTab.getByRole("button", { name: /Sua história continua/ }),
    ).toBeVisible();
    await privacy
      .getByRole("button", { name: "Apagar dados deste aparelho", exact: true })
      .click();
    const erase = privacy.getByRole("dialog", {
      name: "Apagar dados deste aparelho?",
      exact: true,
    });
    await expect(erase).toBeVisible();
    await screenshot(privacy, "apagar-dados-confirmacao");
    await erase.getByRole("button", { name: "Cancelar", exact: true }).click();
    expect(
      await privacy.evaluate(
        () => !!localStorage.getItem("dizisso.session.v1"),
      ),
    ).toBe(true);
    await privacy
      .getByRole("button", { name: "Apagar dados deste aparelho", exact: true })
      .click();
    await erase
      .getByRole("button", { name: "Apagar agora", exact: true })
      .click();
    await expect(
      privacy.getByRole("heading", { name: /Uma pista/ }),
    ).toBeVisible();
    await expect(otherTab.locator(".connection-banner")).toHaveText(
      "Os dados do jogo foram apagados em outra aba. Volte ao início para criar outra sala.",
    );
    await expect(
      waitingTab.getByRole("button", { name: /Sua história continua/ }),
    ).toHaveCount(0);
    await expect(waitingTab.getByLabel("Seu nome")).toHaveValue("");
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(
      await privacy.evaluate(() =>
        Object.keys(localStorage).filter((key) =>
          /^(dizisso|entrelinhas)\.(session|host)\./.test(key),
        ),
      ),
    ).toEqual([]);
    expect(
      await privacy.evaluate(() =>
        localStorage.getItem("outro.projeto.fixture"),
      ),
    ).toBe("preservado");
    results.network.localEraseVerified = true;
    await privacy.context().close();
  }
  await checkModalDismissal(browser, url());
  results.modalDismissalVerified = true;
  const visual = await page(1440, 1000);
  await visual.goto(url());
  const inputColors = await visual.getByLabel("Seu nome").evaluate((input) => {
    const style = getComputedStyle(input);
    return {
      border: style.borderTopColor,
      background: style.backgroundColor,
      placeholder: getComputedStyle(input, "::placeholder").color,
    };
  });
  expect(
    contrastRatio(inputColors.border, inputColors.background),
  ).toBeGreaterThanOrEqual(3);
  expect(
    contrastRatio(inputColors.placeholder, inputColors.background),
  ).toBeGreaterThanOrEqual(4.5);
  await expect(
    visual.getByRole("heading", { name: /Uma pista/ }),
  ).toBeVisible();
  await expect(visual).toHaveTitle(/Dizisso/);
  await expect(visual.locator(".creator-credit")).toHaveAttribute(
    "href",
    "https://github.com/viniciusrp64",
  );
  await visual
    .getByRole("button", { name: "Sobre e privacidade", exact: true })
    .click();
  await expect(
    visual.getByRole("dialog", { name: "Sobre o Dizisso", exact: true }),
  ).toBeVisible();
  await expect(visual.getByText(/O navegador salva sua sessão/)).toBeVisible();
  const license = visual.getByRole("link", {
    name: "Licença MIT",
    exact: true,
  });
  const legal = await visual.request.get(
    new URL(await license.getAttribute("href"), visual.url()).href,
  );
  expect(legal.status()).toBe(200);
  expect(await legal.text()).toContain("Copyright (c) 2026 Vinicius");
  await visual.getByRole("button", { name: "Fechar", exact: true }).click();
  expect(await visual.locator("body").innerText()).not.toContain("Entrelinhas");
  await screenshot(visual, "home-desktop");
  await noOverflow(visual, "home desktop");
  await visual.setViewportSize({ width: 390, height: 844 });
  await screenshot(visual, "home-mobile");
  await noOverflow(visual, "home mobile");
  await visual.setViewportSize({ width: 320, height: 740 });
  await noOverflow(visual, "home 320");
  await visual.getByLabel("Seu nome").fill("Nome preservado");
  await visual.getByRole("button", { name: "Como jogar", exact: true }).click();
  const homeManual = visual.getByRole("dialog", {
    name: "Como jogar Dizisso",
  });
  await expect(homeManual).toBeVisible();
  await homeManual
    .getByRole("button", { name: "Quantas cartas?", exact: true })
    .click();
  await expect(
    homeManual.getByRole("heading", {
      name: "3. Quantas cartas cada um joga?",
    }),
  ).toBeInViewport();
  expect(
    await homeManual.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  await screenshot(visual, "manual-cartas-320");
  await homeManual
    .getByRole("button", { name: "Uma rodada de exemplo", exact: true })
    .click();
  await expect(
    homeManual.getByRole("heading", { name: "6. Uma rodada de exemplo" }),
  ).toBeInViewport();
  await homeManual
    .getByRole("button", { name: "Entendi, vamos jogar", exact: true })
    .click();
  await expect(visual.getByLabel("Seu nome")).toHaveValue("Nome preservado");
  await visual.context().close();
  for (const count of process.env.E2E_PLAYERS
    ? process.env.E2E_PLAYERS.split(",").map(Number)
    : process.env.E2E_QUICK
      ? [3]
      : [3, 10]) {
    console.log(
      `Cenário ${count}: criando sala e pareando aparelhos sem WebRTC.`,
    );
    const host = await page(390, 844);
    await host.addInitScript(() => {
      window.fixtureVibrations = [];
      Object.defineProperty(document, "visibilityState", { value: "visible" });
      Object.defineProperty(navigator, "vibrate", {
        value: (pattern) => {
          window.fixtureVibrations.push(pattern);
          return true;
        },
      });
    });
    await host.goto(url());
    await host.getByLabel("Seu nome").fill("Pessoa 1");
    await host.getByRole("button", { name: "Criar sala e convidar" }).click();
    await expect(host.locator(".game-shell")).toHaveAttribute(
      "data-connected",
      "connected",
      { timeout: 15000 },
    );
    const code = await host.evaluate(
      () => JSON.parse(localStorage.getItem("dizisso.session.v1")).code,
    );
    const phones = [host];
    const hostPin = await host.evaluate(
      () =>
        JSON.parse(localStorage.getItem("dizisso.session.v1")).hostFingerprint,
    );
    expect(hostPin).toMatch(/^[a-f0-9]{64}$/);
    for (let i = 1; i < count; i++) {
      const p = await page(i % 2 ? 360 : 390, i % 2 ? 740 : 844);
      phones.push(p);
      await p.goto(`${url(code)}${i === 1 ? `#host=${hostPin}` : ""}`);
      await p.getByLabel("Seu nome").fill(`Pessoa ${i + 1}`);
      await p
        .getByRole("button", { name: "Entrar na sala", exact: true })
        .click();
      await expect(p.locator(".game-shell")).toHaveAttribute(
        "data-connected",
        "connected",
        { timeout: 20000 },
      );
      expect(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("dizisso.session.v1"))
              .hostFingerprint,
        ),
      ).toBe(hostPin);
    }
    await expect(host.getByTestId("lobby-player")).toHaveCount(count);
    await noOverflow(host, `lobby ${count}`);
    await screenshot(host, `lobby-${count}`);
    let central;
    if (count === 10 || process.env.E2E_CENTRAL === "1") {
      central = await page(1920, 1080);
      await central.goto(url(code, true));
      await central
        .getByRole("button", { name: "Entrar na sala", exact: true })
        .click();
      await expect(central.locator(".game-shell")).toHaveAttribute(
        "data-connected",
        "connected",
        { timeout: 15000 },
      );
      await expect(host.getByTestId("lobby-player")).toHaveCount(count);
    }
    const states = () =>
      host.evaluate(
        (code) =>
          JSON.parse(localStorage.getItem(`dizisso.host.v1.${code}`)).state,
        code,
      );
    const identities = async () => {
      const map = new Map();
      for (const p of phones) {
        const id = await p.evaluate(
          () => JSON.parse(localStorage.getItem("dizisso.session.v1")).playerId,
        );
        map.set(id, p);
      }
      return map;
    };
    const byId = await identities();
    const all = central ? [...phones, central] : phones;
    if (central) await expect(central.locator(".lobby-colors")).toHaveCount(0);
    if (!live) {
      // Synthetic invalid traffic is sent ONLY to the disposable local broker.
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(`entrelinhas-v2/${code}`),
      );
      const hash = Array.from(new Uint8Array(digest))
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 40);
      const topic = `entrelinhas/v2/${hash}/hello`;
      await Promise.all(
        Array.from(
          { length: 500 },
          () =>
            new Promise((resolve, reject) =>
              brokers[0].publish(
                {
                  topic,
                  qos: 0,
                  retain: false,
                  payload: Buffer.from(
                    JSON.stringify({
                      id: crypto.randomUUID(),
                      value: { iv: "invalid", body: "invalid" },
                    }),
                  ),
                },
                (error) => (error ? reject(error) : resolve()),
              ),
            ),
        ),
      );
      await new Promise((resolve) => setTimeout(resolve, 1100));
      expect((await states()).players).toHaveLength(count);
      console.log(
        `Cenário ${count}: tráfego inválido local descartado; seguindo com ações normais.`,
      );
    }
    const beforeColors = await states();
    let raceLoser;
    if (!live) {
      racingClients.clear();
      arrivedRacers.clear();
      for (const p of [phones[1], phones[2]])
        racingClients.add(
          await p.evaluate(
            () =>
              JSON.parse(localStorage.getItem("dizisso.session.v1")).clientId,
          ),
        );
      try {
        holdColorPackets = true;
        await Promise.all(
          [phones[1], phones[2]].map((p) =>
            p.getByTestId("lobby-color-10").click(),
          ),
        );
        await expect.poll(() => arrivedRacers.size, { timeout: 5000 }).toBe(2);
      } finally {
        holdColorPackets = false;
        deferredColorPackets.splice(0).forEach((send) => send());
      }
      await expect
        .poll(
          async () =>
            (await states()).players.filter((p) => p.color === 10).length,
        )
        .toBe(1);
      const afterRace = await states();
      const loser = [phones[1], phones[2]].find(
        (p) =>
          afterRace.players.find((player) => byId.get(player.id) === p)
            .color !== 10,
      );
      await expect(loser.getByRole("alert")).toContainText(
        "Essa cor acabou de ser escolhida",
      );
      const loserId = afterRace.players.find(
        (player) => byId.get(player.id) === loser,
      ).id;
      expect(afterRace.players.find((p) => p.id === loserId).color).toBe(
        beforeColors.players.find((p) => p.id === loserId).color,
      );
      raceLoser = loser;
    } else {
      await phones[1].getByTestId("lobby-color-10").click();
      await expect(phones[1].getByTestId("lobby-color-10")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    }
    await host.getByTestId("lobby-color-11").click();
    await expect(host.getByTestId("lobby-color-11")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(phones[1].getByTestId("lobby-color-11")).toBeDisabled();
    if (raceLoser) {
      // O próximo estado do host não deve apagar a rejeição da escolha anterior.
      await expect(raceLoser.getByTestId("lobby-color-11")).toBeDisabled();
      await expect(raceLoser.getByRole("alert")).toContainText(
        "Essa cor acabou de ser escolhida",
      );
      await raceLoser
        .getByRole("button", { name: "Fechar aviso", exact: true })
        .click();
      await expect(raceLoser.getByRole("alert")).toHaveCount(0);
    }
    const chosenColors = (await states()).players.map((p) => ({
      id: p.id,
      color: p.color,
    }));
    expect(new Set(chosenColors.map((p) => p.color)).size).toBe(count);
    if (count === 3 && !live) {
      // Both local paths fail together. Public services are never affected.
      const beforeOutage = (await states()).players.map((p) => ({
        id: p.id,
        color: p.color,
      }));
      relayOutage = true;
      for (const wss of websockets)
        for (const ws of wss.clients) ws.terminate();
      for (const p of all)
        await expect(p.locator(".game-shell")).not.toHaveAttribute(
          "data-connected",
          "connected",
          { timeout: 15000 },
        );
      await expect(phones[1].locator(".connection-note")).toHaveText(
        "Aguardando o organizador reconectar…",
        { timeout: 35000 },
      );
      relayOutage = false;
      for (const p of all)
        await expect(p.locator(".game-shell")).toHaveAttribute(
          "data-connected",
          "connected",
          { timeout: 25000 },
        );
      expect(
        (await states()).players.map((p) => ({ id: p.id, color: p.color })),
      ).toEqual(beforeOutage);
      results.network.totalOutageRecovered = true;
      console.log(
        "Dois relays locais recuperados; lugares/cores preservados, seguindo a partida.",
      );
    }
    await noOverflow(host, `escolha de cor ${count}`);
    await screenshot(host, `cores-${count}`);
    if (count === 3) {
      await host.setViewportSize({ width: 320, height: 740 });
      await noOverflow(host, "paleta de cores 320");
      await host.setViewportSize({ width: 390, height: 844 });
    }
    const beforeManual = await states();
    for (const p of [host, phones[1]]) {
      await p.getByRole("button", { name: "Como jogar", exact: true }).click();
      const manual = p.getByRole("dialog", { name: "Como jogar Dizisso" });
      await manual
        .getByRole("button", { name: "Pontuação", exact: true })
        .click();
      await expect(
        manual.getByRole("heading", { name: "5. Como ganhar pontos" }),
      ).toBeInViewport();
      await manual
        .getByRole("button", { name: "Entendi, vamos jogar", exact: true })
        .click();
      await expect(p.getByTestId("lobby-player")).toHaveCount(count);
    }
    expect((await states()).players.map((p) => p.id)).toEqual(
      beforeManual.players.map((p) => p.id),
    );
    expect((await states()).phase).toBe("lobby");
    const hostOptions = host.getByRole("button", { name: "Opções da partida" });
    const vibration = host.getByRole("switch", { name: "Vibração" });
    const closeHostOptions = host
      .getByRole("dialog", { name: "No seu ritmo" })
      .getByRole("button", { name: "Fechar", exact: true });
    await hostOptions.click();
    await expect(vibration).toHaveAttribute("aria-checked", "true");
    await closeHostOptions.click();

    await host.getByRole("button", { name: "Começar a partida" }).click();
    await expect
      .poll(() => host.evaluate(() => window.fixtureVibrations.length))
      .toBeGreaterThan(0);

    await hostOptions.click();
    const preferenceTab = await host.context().newPage();
    try {
      await preferenceTab.goto(url());
      await preferenceTab.evaluate(() =>
        localStorage.setItem("dizisso.vibration", "false"),
      );
      await expect(vibration).toHaveAttribute("aria-checked", "false");
    } finally {
      await preferenceTab.close();
    }
    await vibration.click();
    await expect(vibration).toHaveAttribute("aria-checked", "true");
    await vibration.click();
    await expect(vibration).toHaveAttribute("aria-checked", "false");
    expect(
      await host.evaluate(() => localStorage.getItem("dizisso.vibration")),
    ).toBe("false");
    await closeHostOptions.click();
    await host.evaluate(() => {
      window.fixtureVibrations.length = 0;
    });
    const rounds = process.env.E2E_ROUNDS
      ? Number(process.env.E2E_ROUNDS)
      : process.env.E2E_QUICK
        ? 2
        : count === 10
          ? 25
          : 2;
    const toFinish = count === 10 && !process.env.E2E_ROUNDS;
    let actualRounds = 0,
      reconnected = false,
      hostRestored = false,
      finished = false;
    for (let turn = 0; turn < rounds; turn++) {
      console.log(`Cenário ${count}: rodada ${turn + 1}.`);
      let state = await states();
      expect(state.phase).toBe("clue");
      await expect(
        host.getByRole("button", { name: "Ver tabuleiro" }),
      ).toBeVisible();
      expect(await host.evaluate(() => window.fixtureVibrations)).toEqual([]);
      actualRounds++;
      const storyteller = state.players[state.narratorIndex];
      const narrator = byId.get(storyteller.id);
      await expect(narrator.locator(".hand-screen")).toBeVisible();
      if (turn === 0) {
        await expect(narrator.getByLabel("Sua pista")).toHaveCSS(
          "border-top-color",
          "rgb(96, 143, 132)",
        );
        const carousel = narrator.locator(".hand-screen .carousel");
        const inactiveDot = narrator
          .locator(".hand-screen .carousel-dots button")
          .nth(1);
        const bounds = await inactiveDot.boundingBox();
        expect(bounds.width).toBeGreaterThanOrEqual(24);
        expect(bounds.height).toBeGreaterThanOrEqual(24);
        const colors = await inactiveDot.evaluate((dot) => [
          getComputedStyle(dot, "::after").backgroundColor,
          getComputedStyle(document.documentElement).backgroundColor,
        ]);
        expect(contrastRatio(...colors)).toBeGreaterThanOrEqual(3);

        await carousel.evaluate((element) => {
          const scrollTo = element.scrollTo.bind(element);
          element.scrollTo = (options) => {
            element.dataset.scrollMode = options.behavior;
            scrollTo(options);
          };
        });
        await narrator.emulateMedia({ reducedMotion: "reduce" });
        await narrator
          .getByRole("button", { name: "Próxima carta", exact: true })
          .click();
        await expect(carousel).toHaveAttribute("data-scroll-mode", "auto");
        await narrator.emulateMedia({ reducedMotion: "no-preference" });
        await narrator
          .getByRole("button", { name: "Carta anterior", exact: true })
          .click();
        await expect(carousel).toHaveAttribute("data-scroll-mode", "smooth");
      }
      if (count === 3 && turn === 0 && !live) {
        const pattern = `**/assets/cards/carta-${String(storyteller.hand[0]).padStart(3, "0")}.webp*`;
        await narrator.route(pattern, (route) => route.abort());
        await narrator.reload();
        await narrator
          .getByRole("button", { name: /Sua história continua/ })
          .click();
        const failed = narrator.locator(
          ".carousel-item.is-active .playing-card",
        );
        await expect(
          failed.getByText("A imagem não carregou.", { exact: true }),
        ).toBeVisible();
        await narrator.getByLabel("Sua pista").fill("Pista com imagem ausente");
        await expect(
          narrator.getByRole("button", {
            name: "Enviar carta e pista",
            exact: true,
          }),
        ).toBeDisabled();
        await expect(failed.locator(".dream-art")).toHaveCount(0);
        const idBefore = await failed.getAttribute("data-card-id");
        await narrator.unroute(pattern);
        await failed
          .getByRole("button", { name: "Recarregar imagem", exact: true })
          .click();
        await expect(failed.locator("img")).toBeVisible();
        expect(await failed.getAttribute("data-card-id")).toBe(idBefore);
        await expect(
          narrator.getByRole("button", {
            name: "Enviar carta e pista",
            exact: true,
          }),
        ).toBeEnabled();
      }
      await narrator.getByLabel("Sua pista").fill(`Era uma vez ${turn + 1}`);
      if (turn === 0) {
        await narrator
          .getByRole("button", { name: "Próxima carta", exact: true })
          .click();
        await expect(
          narrator.locator(".carousel-dots button[aria-current=true]"),
        ).toHaveAttribute("aria-label", "Ir à carta 2");
        await narrator
          .getByRole("button", { name: "Carta anterior", exact: true })
          .click();
        await narrator.locator(".carousel-item.is-active .card-touch").click();
        await expect(
          narrator.getByRole("dialog", { name: "Olhe de perto" }),
        ).toBeVisible();
        await narrator
          .getByRole("button", { name: "Fechar", exact: true })
          .click();
        await screenshot(narrator, `narrador-${count}`);
        // Gesto real: arrastar para cima envia a carta com a pista, sem chamar o motor por fora.
        const box = await narrator
          .locator(".carousel-item.is-active .card-touch")
          .boundingBox();
        await narrator.mouse.move(
          box.x + box.width / 2,
          box.y + box.height * 0.7,
        );
        await narrator.mouse.down();
        await narrator.mouse.move(
          box.x + box.width / 2,
          box.y + box.height * 0.7 - 145,
          { steps: 8 },
        );
        await narrator.mouse.up();
      } else
        await narrator
          .getByRole("button", { name: "Enviar carta e pista", exact: true })
          .click();
      await expect(host.locator(".game-shell")).toHaveAttribute(
        "data-phase",
        "submit",
      );
      for (const participant of state.players.filter(
        (p) => p.id !== storyteller.id,
      )) {
        const p = byId.get(participant.id);
        await expect(p.locator(".hand-screen")).toBeVisible();
        if (count === 3) {
          await p
            .getByRole("button", { name: "Escolher esta carta", exact: true })
            .click();
          await p
            .getByRole("button", { name: "Próxima carta", exact: true })
            .click();
          await expect(
            p.getByRole("button", { name: "Escolher esta carta", exact: true }),
          ).toBeVisible();
          await p
            .getByRole("button", { name: "Escolher esta carta", exact: true })
            .click();
        } else
          await p
            .getByRole("button", { name: "Enviar esta carta", exact: true })
            .click();
      }
      await expect(host.locator(".game-shell")).toHaveAttribute(
        "data-phase",
        "vote",
      );
      await expect(narrator.locator(".vote-screen")).toBeVisible();
      await expect(
        narrator.getByRole("button", { name: /^Votar na carta/ }),
      ).toHaveCount(0);
      await narrator
        .getByRole("button", { name: "Próxima carta", exact: true })
        .click();
      await expect(narrator.locator(".table-owner")).toHaveCount(0);
      state = await states();
      const correct = state.table.find(
        (c) => c.ownerId === storyteller.id,
      ).slot;
      expect(state.table).toHaveLength(count === 3 ? 5 : count);
      if (turn === 0) {
        const participant = byId.get(
          state.players.find((p) => p.id !== storyteller.id).id,
        );
        await participant
          .getByRole("button", { name: "Ver tabuleiro", exact: true })
          .click();
        await expect(
          participant.getByRole("dialog", { name: "A história até aqui" }),
        ).toBeVisible();
        await expect(participant.locator(".table-owner")).toHaveCount(0);
        await screenshot(participant, `vista-superior-${count}`);
        await participant
          .getByRole("button", { name: "Fechar", exact: true })
          .click();
        if (central) {
          await screenshot(central, "central-votacao-10");
          await centralFits(central, "central votação");
        }
      }
      for (const [i, participant] of state.players
        .filter((p) => p.id !== storyteller.id)
        .entries()) {
        const p = byId.get(participant.id);
        const slot =
          count === 10 && turn === 0 && i > 1
            ? state.table.find(
                (c) =>
                  c.ownerId !== storyteller.id && c.ownerId !== participant.id,
              ).slot
            : correct;
        await expect(p.locator(".vote-screen")).toBeVisible();
        if (count === 3 && turn === 0 && i === 0 && !live) {
          const pattern = `**/assets/cards/carta-${String(state.table.find((c) => c.slot === slot).cardId).padStart(3, "0")}.webp*`;
          await p.route(pattern, (route) => route.abort());
          await p.reload();
          await p
            .getByRole("button", { name: /Sua história continua/ })
            .click();
          await expect(p.locator(".vote-screen")).toBeVisible();
          await p
            .getByRole("button", { name: `Ir à carta ${slot}`, exact: true })
            .click();
          const failed = p.locator(".carousel-item.is-active .playing-card");
          await expect(
            failed.getByText("A imagem não carregou.", { exact: true }),
          ).toBeVisible();
          await expect(
            p.getByRole("button", {
              name: `Votar na carta ${slot}`,
              exact: true,
            }),
          ).toBeDisabled();
          await p.unroute(pattern);
          await failed
            .getByRole("button", { name: "Recarregar imagem", exact: true })
            .click();
          await expect(failed.locator("img")).toBeVisible();
        }

        await p
          .getByRole("button", { name: `Ir à carta ${slot}`, exact: true })
          .click();
        const vote = p.getByRole("button", {
          name: `Votar na carta ${slot}`,
          exact: true,
        });
        await expect(vote).toBeVisible();
        await vote.click();
        if (i === 0) {
          await expect(
            p.getByRole("heading", { name: "Seu voto está guardado." }),
          ).toBeVisible();
          const still = await states();
          expect(still.result).toBeNull();
        }
      }
      await expect(host.locator(".game-shell")).toHaveAttribute(
        "data-phase",
        "reveal",
      );
      state = await states();
      for (const p of all) {
        await expect(p.locator(".game-shell")).toHaveAttribute(
          "data-phase",
          "reveal",
        );
        await expect(p.locator(".hand-screen")).toHaveCount(0);
      }
      if (turn === 0) {
        await expect(host.locator(".spotlight-card")).toBeVisible({
          timeout: 5000,
        });
        if (count === 3) {
          const spotlight = await host.locator(".spotlight-card").boundingBox();
          const stage = await host.getByTestId("board").boundingBox();
          expect(spotlight.width).toBeGreaterThan(stage.width * 0.5);
          await host
            .getByRole("button", {
              name: "Ampliar carta do narrador",
              exact: true,
            })
            .click();
          await expect(
            host.getByRole("dialog", { name: "Olhe de perto", exact: true }),
          ).toBeVisible();
          await host
            .getByRole("button", { name: "Fechar", exact: true })
            .click();
        }
        await screenshot(host, `revelacao-${count}`);
        await noOverflow(host, `revelação ${count}`);
        if (central) await screenshot(central, "central-revelacao-10");
      }
      const next = host.getByRole("button", {
        name: state.result.winners.length
          ? "Ver quem imaginou mais longe"
          : "Próxima história",
        exact: true,
      });
      await expect(next).toBeVisible({ timeout: 90000 });
      for (const guest of [...byId.values()].filter((p) => p !== host)) {
        await expect(
          guest.getByRole("button", {
            name: state.result.winners.length
              ? "Ver quem imaginou mais longe"
              : "Próxima história",
            exact: true,
          }),
        ).toBeDisabled();
      }
      for (const p of state.players) {
        expect(
          await host
            .locator(`.board-pawn[data-player-id="${p.id}"]`)
            .getAttribute("data-score"),
        ).toBe(String(p.score));
      }
      if (turn === 0 && count === 10) {
        await centralFits(central, "central resultado");
        await screenshot(central, "central-pontos-10");
      }
      await next.click();
      if (state.result.winners.length) {
        await expect(host.locator(".podium-screen")).toBeVisible();
        await screenshot(host, "podio-10");
        await screenshot(central, "podio-central-10");
        await centralFits(central, "central pódio");
        finished = true;
        break;
      }
      if (turn === 0) {
        const phone = phones[1];
        const before = await phone.evaluate(
          () => JSON.parse(localStorage.getItem("dizisso.session.v1")).playerId,
        );
        await phone.reload();
        await phone
          .getByRole("button", { name: /Sua história continua/ })
          .click();
        await expect(phone.locator(".game-shell")).toHaveAttribute(
          "data-connected",
          "connected",
          { timeout: 15000 },
        );
        expect(
          await phone.evaluate(
            () =>
              JSON.parse(localStorage.getItem("dizisso.session.v1")).playerId,
          ),
        ).toBe(before);
        expect((await states()).players).toHaveLength(count);
        reconnected = true;
        if (count === 3 && !live) {
          // Exercise a real host snapshot from the original storage namespace.
          await host.evaluate((code) => {
            for (const suffix of [
              "session.v1",
              `host.v1.${code}`,
              `display.${code}`,
            ]) {
              const value = localStorage.getItem(`dizisso.${suffix}`);
              if (value !== null) {
                localStorage.setItem(`entrelinhas.${suffix}`, value);
                localStorage.removeItem(`dizisso.${suffix}`);
              }
            }
            localStorage.removeItem("dizisso.migrated.v1");
          }, code);
        }
        await host.reload();
        await host
          .getByRole("button", { name: /Sua história continua/ })
          .click();
        await expect(host.locator(".game-shell")).toHaveAttribute(
          "data-connected",
          "connected",
          { timeout: 15000 },
        );
        for (const p of all)
          await expect(p.locator(".game-shell")).toHaveAttribute(
            "data-connected",
            "connected",
            { timeout: 20000 },
          );
        expect(
          (await states()).players.map((p) => ({ id: p.id, color: p.color })),
        ).toEqual(chosenColors);
        await hostOptions.click();
        await expect(vibration).toHaveAttribute("aria-checked", "false");
        await closeHostOptions.click();
        hostRestored = true;
        await expect
          .poll(
            async () =>
              (await states()).players.filter((p) => p.connected).length,
            { timeout: 20000 },
          )
          .toBe(count);
        expect((await states()).players).toHaveLength(count);
        if (count === 10 && !live) {
          // Derruba completamente um caminho. A rodada seguinte precisa usar só o outro.
          websockets[0].clients.forEach((ws) => ws.terminate());
          await new Promise((resolve) => websockets[0].close(resolve));
          results.network.primaryRelayDisconnected = true;
          for (const p of all)
            await expect(p.locator(".game-shell")).toHaveAttribute(
              "data-connected",
              "connected",
              { timeout: 15000 },
            );
          console.log("Relay primário desligado; continuando pelo secundário.");
        }
      }
    }
    if (toFinish) {
      expect(finished).toBe(true);
      await host
        .getByRole("button", { name: "Mais uma história?", exact: true })
        .click();
      await expect(host.getByTestId("lobby-player")).toHaveCount(10);
      expect((await states()).players.every((p) => p.score === 0)).toBe(true);
      expect(
        (await states()).players.map((p) => ({ id: p.id, color: p.color })),
      ).toEqual(chosenColors);
    }
    if (count === 3 && !live) {
      const current = await states();
      const leaving = current.players.find((p) => byId.get(p.id) !== host);
      const removedPage = byId.get(leaving.id);
      await host
        .getByRole("button", { name: "Opções da partida", exact: true })
        .click();
      await host
        .getByRole("button", { name: new RegExp(`Retirar ${leaving.name}`) })
        .click();
      await host
        .getByRole("button", { name: "Confirmar", exact: true })
        .click();
      await expect(
        host.getByRole("heading", { name: "Partida encerrada", exact: true }),
      ).toBeVisible();
      await expect(
        removedPage.getByRole("heading", {
          name: "Você saiu da partida.",
          exact: true,
        }),
      ).toBeVisible();
      await host
        .getByRole("button", { name: "Mais uma história?", exact: true })
        .click();
      await expect(host.getByTestId("lobby-player")).toHaveCount(2);
      const remaining = (await states()).players;
      expect(remaining).toHaveLength(2);
      const guest = byId.get(remaining.find((p) => byId.get(p.id) !== host).id);
      await host.close();
      await expect(guest.locator(".connection-note")).toHaveText(
        "Aguardando o organizador reconectar…",
        { timeout: 35000 },
      );
      const note = await guest.locator(".connection-note").boundingBox();
      expect(note.height).toBeLessThanOrEqual(40);
      await expect(guest.locator("dialog[open]")).toHaveCount(0);
      await screenshot(guest, "espera-host-discreta");
    }
    results.scenarios.push({
      players: count,
      central: !!central,
      rounds: actualRounds,
      reconnected,
      hostRestored,
      finished,
    });
    console.log(
      `Cenário ${count}: ${actualRounds} rodadas; reconexão ${reconnected}; organizador restaurado ${hostRestored}; final ${finished}.`,
    );
    for (const p of all) await p.context().close();
  }
  expect(results.network.plaintextLeaks).toBe(0);
  expect(results.errors).toEqual([]);
  expect(results.cspUnexpected).toEqual([]);
  console.log(
    "Navegador: testes passaram; zero erros JS, zero violações CSP inesperadas e zero mãos/votos em texto aberto no relay.",
  );
} catch (error) {
  results.failure = error.message;
  console.error(error.stack);
  if (browser)
    for (const [i, context] of browser.contexts().entries()) {
      const p = context.pages()[0];
      if (p)
        try {
          await screenshot(p, `falha-${i}`);
        } catch {}
    }
  process.exitCode = 1;
} finally {
  await writeFile(
    ".test-out/resultados.json",
    JSON.stringify(results, null, 2) + "\n",
  );
  if (browser) await browser.close();
  websockets.forEach((wss) => wss.clients.forEach((ws) => ws.terminate()));
  for (const aedes of brokers)
    await new Promise((resolve) => aedes.close(resolve));
  for (const server of servers)
    await new Promise((resolve) => server.close(resolve));
}
