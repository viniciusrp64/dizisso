import { expect } from "@playwright/test";

// A rodada continua no teste principal, inclusive o envio das cartas desta mão.
export async function checkReentry(host, phone, states, url, screenshot) {
  const session = () =>
    phone.evaluate(() =>
      JSON.parse(localStorage.getItem("dizisso.session.v1")),
    );
  const { code, hostFingerprint, playerId, clientId, token, name } =
    await session();
  const before = await states();
  const player = before.players.find((p) => p.id === playerId);
  const hand = phone.locator(".hand-screen .playing-card");
  const resume = phone.getByRole("button", {
    name: "Retomar partida",
    exact: true,
  });
  const leave = async () => {
    await phone.locator(".game-header .brand").click();
    await phone.getByRole("button", { name: "Sair e guardar lugar" }).click();
    await expect(host.locator(".connection-note")).toContainText(name);
    await expect(phone.locator(".resume-card")).toBeInViewport();
  };
  const checkHand = async () => {
    await expect(hand).toHaveCount(player.hand.length, { timeout: 15000 });
    expect(
      await hand.evaluateAll((cards) =>
        cards.map((c) => Number(c.dataset.cardId)),
      ),
    ).toEqual(player.hand);
    expect(await session()).toMatchObject({
      code,
      playerId,
      clientId,
      token,
      hostFingerprint,
    });
    await expect(host.locator(".connection-note")).toHaveCount(0);
    const after = await states();
    expect(after.phase).toBe("submit");
    expect(after.round).toBe(before.round);
    expect(after.players).toEqual(before.players);
  };

  await expect(hand).toHaveCount(player.hand.length);
  await leave();
  // Cancelar a busca por outro código não pode apagar as credenciais.
  await phone.getByRole("tab", { name: "Entrar com código" }).click();
  const field = phone.getByLabel("Código da sala");
  await field.fill(code === "22222222" ? "33333333" : "22222222");
  await phone.getByRole("button", { name: "Entrar na sala" }).click();
  await phone.getByRole("button", { name: "Voltar ao início" }).click();
  await phone.getByRole("tab", { name: "Entrar com código" }).click();
  await field.fill(`${code.slice(0, 4)} ${code.slice(4)}`.toLowerCase());
  await expect(phone.getByLabel("Seu nome")).toHaveValue(name);
  await expect(resume).toBeVisible();
  await screenshot(phone, "retomar-pelo-codigo");
  await resume.click();
  await checkHand();

  await leave();
  await phone.goto(`${url(code)}#host=${"0".repeat(64)}`);
  await resume.click();
  await expect(phone.getByRole("alert")).toContainText(
    "organizador da sala salva",
  );
  await phone.goto(`${url(code, true)}#host=${hostFingerprint}`);
  await phone.getByRole("button", { name: "Entrar na sala" }).click();
  await expect(phone.locator(".central-layout")).toBeVisible({
    timeout: 15000,
  });
  await expect(hand).toHaveCount(0);
  expect((await session()).token).toBe(token);
  await phone.goto(`${url(code)}#host=${hostFingerprint}`);
  await resume.click();
  await checkHand();
}
