import { expect } from "@playwright/test";

export async function checkModalDismissal(browser, url) {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 1000 },
  ]) {
    const context = await browser.newContext({ viewport, hasTouch: true });
    try {
      const page = await context.newPage();
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      const dialog = page.getByRole("dialog", {
        name: "Sobre o Dizisso",
        exact: true,
      });
      const open = async () => {
        await page
          .getByRole("button", { name: "Sobre e privacidade", exact: true })
          .click();
        await expect(dialog).toBeVisible();
      };
      for (const input of ["mouse", "touch"]) {
        const click = (x, y) =>
          input === "touch"
            ? page.touchscreen.tap(x, y)
            : page.mouse.click(x, y);
        for (const edge of ["top", "right", "bottom", "left"]) {
          await open();
          if (edge === "bottom") {
            // On narrow screens, scroll past the content to expose the bottom padding.
            await dialog.evaluate((element) => {
              element.scrollTop = element.scrollHeight;
            });
          }
          const box = await dialog.boundingBox();
          // Hit the dialog's own padding, outside its child elements.
          const [x, y] = {
            top: [box.x + box.width / 2, box.y + 5],
            right: [box.x + box.width - 5, box.y + box.height / 2],
            bottom: [box.x + box.width / 2, box.y + box.height - 5],
            left: [box.x + 5, box.y + box.height / 2],
          }[edge];
          expect(
            await dialog.evaluate(
              (element, [x, y]) =>
                element.ownerDocument.elementFromPoint(x, y) === element,
              [x, y],
            ),
            `${viewport.width}px ${input}: ${edge} padding targets the dialog`,
          ).toBe(true);
          await click(x, y);
          await expect(
            dialog,
            `${viewport.width}px ${input}: ${edge} padding stays open`,
          ).toBeVisible();
          await dialog
            .getByRole("button", { name: "Fechar", exact: true })
            .click();
          await expect(dialog).toHaveCount(0);
        }
        await open();
        const heading = await dialog
          .getByRole("heading", { name: "Sobre o Dizisso", exact: true })
          .boundingBox();
        await click(
          heading.x + heading.width / 2,
          heading.y + heading.height / 2,
        );
        await expect(dialog).toBeVisible();
        await click(1, 1);
        await expect(dialog).toHaveCount(0);
      }
      await open();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    } finally {
      await context.close();
    }
  }
}
