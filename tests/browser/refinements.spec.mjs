import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#projects-grid .project-list-item")).toHaveCount(
    5,
  );
  await page.evaluate(() => document.fonts.ready);
});
test("five single-column text projects and no duplicated PathLab demo", async ({
  page,
}) => {
  await expect(
    page.locator(".path-lab,#lab-grid,.project-spotlight-card"),
  ).toHaveCount(0);
  await expect(
    page.locator("#projects-grid h3").filter({ hasText: /^PathLab$/ }),
  ).toHaveCount(1);
  const boxes = await page
    .locator("#projects-grid .project-list-item")
    .evaluateAll((items) =>
      items.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }),
    );
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].x).toBeCloseTo(boxes[0].x, 0);
    expect(boxes[i].y).toBeGreaterThanOrEqual(
      boxes[i - 1].y + boxes[i - 1].h - 1,
    );
  }
});
test("body text and internship callout are readable", async ({ page }) => {
  for (const selector of [
    '.hero-copy [data-i18n="hero.description"]',
    ".availability-note",
    ".project-list-content>p",
  ]) {
    expect(
      await page
        .locator(selector)
        .first()
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
    ).toBeGreaterThanOrEqual(selector === ".availability-note" ? 15 : 16);
  }
});
test("current work links and translated continuous maintenance label", async ({
  page,
}) => {
  await expect(
    page.locator('[data-current-work="mmTransport"]'),
  ).toHaveAttribute("href", "https://www.mmta.ch/");
  await expect(page.locator('[data-current-work="umr"]')).toHaveAttribute(
    "href",
    /UMR-Useless/,
  );
  await expect(page.locator('[data-current-work="agentDock"]')).toHaveAttribute(
    "href",
    "https://github.com/AleksZyro/Agent-Dock",
  );
  await expect(page.locator('[data-current-work="agentDock"]')).toContainText(
    "Agent Dock",
  );
  await expect(
    page.locator('[data-current-work="aargoclean"]'),
  ).not.toHaveAttribute("href");
  for (const [lang, text, privateLabel] of [
    ["en", "Continuously maintained", "Private repository"],
    ["fr", "Amélioration continue", "Dépôt privé"],
    ["sr", "Kontinuirano se razvija", "Privatni repozitorijum"],
    ["sr-cyrl", "Континуирано се развија", "Приватни репозиторијум"],
    ["de", "Kontinuierlich in Arbeit", "Privates Repository"],
  ]) {
    await page.locator("#language-menu-button").click();
    await page.locator(`.lang-option[data-lang="${lang}"]`).click();
    await expect(
      page.locator('[data-current-work="mmTransport"]'),
    ).toContainText(text);
    await expect(page.locator('[data-current-work="agentDock"]')).toContainText(
      privateLabel,
    );
  }
});
test("certificate separators exist between rows, not below the final row", async ({
  page,
}) => {
  const cards = await page
    .locator("#certificates-grid>.item-card")
    .evaluateAll((items) =>
      items.map((e) => ({
        top: e.getBoundingClientRect().top,
        border: parseFloat(getComputedStyle(e).borderBottomWidth),
      })),
    );
  const lastTop = Math.max(...cards.map((e) => e.top));
  for (const card of cards) {
    expect(card.border).toBe(Math.abs(card.top - lastTop) < 3 ? 0 : 1);
  }
});
test("contribution SVG has no blue wrapper and OSS ends with a separator", async ({
  page,
}) => {
  const graph = page.locator(".contribution-strip");
  await expect(graph.locator("img")).toHaveAttribute(
    "src",
    /assets\/contribution-graphic.svg/,
  );
  expect(await graph.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe(
    "0px",
  );
  const list = page.locator(".open-source-more-card .open-source-more-list");
  const last = list.locator("a").last();
  await expect(last).toContainText("2616");
  expect(
    await last.evaluate((e) => getComputedStyle(e).borderBottomWidth),
  ).toBe("1px");
  expect(
    await last.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
  ).toBeGreaterThanOrEqual(16);
});
test("streak numbers are centred independently of their flames", async ({ page }) => {
  await page.evaluate(() => document.fonts.ready);
  const streaks = page.locator(".github-streak-item");
  await expect(streaks).toHaveCount(2);
  await expect(page.locator(".github-streak-flame")).toHaveCount(2);
  const geometry = await streaks.evaluateAll((items) => items.map((item) => {
    const number = item.querySelector("strong").getBoundingClientRect();
    const label = item.querySelector(".github-streak-label").getBoundingClientRect();
    const period = item.querySelector(".github-streak-period")?.getBoundingClientRect();
    return {
      offset: Math.abs((number.left + number.right - label.left - label.right) / 2),
      periodBelowLabel: !period || period.top >= label.bottom,
    };
  }));
  for (const item of geometry) {
    expect(item.offset).toBeLessThan(1);
    expect(item.periodBelowLabel).toBe(true);
  }
  await expect(page.locator(".github-streak-period")).toHaveText("(12 Monate)");
});

test("contact heading has a plain colour and a readable ampersand", async ({
  page,
}) => {
  await expect(page.locator("#contact-title")).toHaveText(
    "Kontakt & Rechtliches",
  );
  await expect(page.locator("#contact .footer-heading .kicker")).toHaveCount(0);
  const style = await page
    .locator("#contact-title")
    .evaluate((e) => ({
      bg: getComputedStyle(e).backgroundImage,
      font: getComputedStyle(e).fontFamily,
      fill: getComputedStyle(e).webkitTextFillColor,
    }));
  expect(style.bg).toBe("none");
  expect(style.font).toContain("Segoe UI");
  expect(style.fill).not.toBe("rgba(0, 0, 0, 0)");
  const contact = page.locator(".footer-contact");
  const columns = await contact.evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns.split(/\s+/).length,
  );
  const width = page.viewportSize().width;
  expect(columns).toBe(width <= 720 ? 1 : 2);
  await expect(contact.locator('a[href="mailto:info@aleksandar-nikolic.ch"]')).toBeVisible();
});
test("legal pages share the theme, support languages and return to the home page", async ({
  page,
}) => {
  await page.locator("#language-menu-button").click();
  await page.locator('.lang-option[data-lang="en"]').click();
  await expect(page.locator(".footer-legal a")).toHaveAttribute(
    "href",
    "rechtliches.html?lang=en",
  );
  await page.locator(".footer-legal a").click();
  await expect(page).toHaveURL(/rechtliches\.html\?lang=en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".legal-block")).not.toHaveCount(0);
  expect(
    await page
      .locator("body")
      .evaluate((e) => getComputedStyle(e).backgroundColor),
  ).toBe("rgb(16, 18, 23)");
  await expect(page.locator("#legal-back")).toHaveAttribute(
    "href",
    "./#contact",
  );
  for (const [lang, html] of [
    ["en", "en"],
    ["fr", "fr"],
    ["sr", "sr-Latn"],
    ["sr-cyrl", "sr-Cyrl"],
    ["de", "de"],
  ]) {
    await page.locator("#legal-language-button").click();
    await page.locator(`#legal-language-menu [data-lang="${lang}"]`).press("Enter");
    await expect(page.locator("html")).toHaveAttribute("lang", html);
    await expect(page.locator("#legal-language-button")).toBeFocused();
    await expect(page.locator("#legal-title")).not.toBeEmpty();
    await expect(page.locator("#impressum p")).toContainText(
      lang === "sr-cyrl" ? "Александар Николић" : "Aleksandar Nikolić",
    );
    await expect(page.locator("#impressum p")).toContainText("info@aleksandar-nikolic.ch");
    await expect(page.locator("#hosting a")).toHaveAttribute("href", "https://www.cloudflare.com/privacypolicy/");
    await expect(page.locator("#datenschutzrechte p")).toContainText("Cloudflare Email Routing");
  }
  await page.locator("#legal-back").click();
  await expect(page).toHaveURL(/\/#contact$/);
});

test("old legal addresses scroll to the corresponding sections", async ({ page }) => {
  for (const id of ["impressum", "datenschutz", "cookies"]) {
    await page.goto(`/${id}.html`);
    await expect(page).toHaveURL(new RegExp(`/rechtliches\\.html#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
});

test("technology labels, icons and independent selection survive language changes", async ({ page }) => {
  const groups = page.locator(".tech-group-card");
  const html = groups.nth(0).getByRole("button", { name: "HTML", exact: true });
  const css = groups.nth(0).getByRole("button", { name: "CSS", exact: true });
  const react = groups.nth(1).getByRole("button", { name: "React", exact: true });
  await expect(groups).toHaveCount(7);
  await expect(page.locator(".tech-brand-icon img")).toHaveCount(27);
  const missingIcons = await page.locator(".tech-brand-icon img").evaluateAll(
    async (images) => {
      const results = await Promise.all(images.map((image) => {
        image.loading = "eager";
        return image.decode().then(() => null, () => image.src);
      }));
      return results.filter(Boolean);
    },
  );
  expect(missingIcons).toEqual([]);

  await html.click();
  await react.click();
  await css.click();
  await expect(html).toHaveAttribute("aria-pressed", "false");
  await expect(css).toHaveAttribute("aria-pressed", "true");
  await expect(react).toHaveAttribute("aria-pressed", "true");
  await css.press("Enter");
  await expect(groups.nth(0)).not.toHaveClass(/has-selected-technology/);
  await expect(groups.nth(1)).toHaveClass(/has-selected-technology/);

  for (const [lang, expectedLabel] of [["sr-cyrl", "ХТМЛ"], ["sr", "HTML"]]) {
    await page.locator("#language-menu-button").click();
    await page.locator(`.lang-option[data-lang="${lang}"]`).click();
    await expect(groups.first().getByRole("button", { name: expectedLabel, exact: true }))
      .toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".tech-brand-html img")).toHaveAttribute(
      "src", "assets/tech-icons/html.svg",
    );
  }
});

test("favourites give translated feedback and respect reduced motion", async ({ page }) => {
  for (const [language, retry, success] of [
    ["de", "Versuch’s nochmals!", "Python ist meine Lieblingssprache."],
    ["en", "Try again!", "Python is my favourite programming language."],
    ["fr", "Essaie encore !", "Python est mon langage de programmation préféré."],
    ["sr", "Pokušaj ponovo!", "Python je moj omiljeni programski jezik."],
    ["sr-cyrl", "Покушај поново!", "Пајтон је мој омиљени програмски језик."],
  ]) {
    await page.goto("/?lang=" + language);
    const group = page.locator(".tech-group-card").nth(2);
    await group.locator(".tech-brand-fastapi").click();
    await expect(group.getByRole("status")).toHaveText(retry);
    await group.locator(".tech-brand-python").click();
    await expect(group.getByRole("status")).toHaveText(success);
    await expect(page.locator(".tech-confetti")).toHaveCount(0);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?lang=de");
  const group = page.locator(".tech-group-card").nth(2);
  await group.locator(".tech-brand-python").click();
  await expect(group.locator(".tech-confetti")).toHaveCount(1);
  await expect(group.locator(".tech-confetti")).toHaveCount(0);
  await group.locator(".tech-brand-fastapi").click();
  await expect(group.getByRole("status")).toHaveText("Versuch’s nochmals!");
  await group.locator(".tech-brand-python").click();
  await expect(group.getByRole("status")).toHaveText("Python ist meine Lieblingssprache.");
  await expect(group.locator(".tech-confetti")).toHaveCount(0);
});

test("project previews preload and never display a stale image during decoding", async ({ page }) => {
  await expect.poll(() => page.evaluate(() =>
    performance.getEntriesByType("resource").filter(entry =>
      /project-demos\/|project-previews\/(vsw|foliolint)/.test(entry.name)
    ).length
  )).toBeGreaterThanOrEqual(5);
  await page.locator("#projects-grid article button").first().click();
  await expect(page.locator("#modal-preview-image")).toBeVisible();
  await page.keyboard.press("Escape");

  // Delay the second image's decode to reproduce a cold/slow preview switch.
  await page.evaluate(() => {
    const image = document.querySelector("#modal-preview-image");
    const decode = image.decode.bind(image);
    image.decode = () => new Promise(resolve => {
      window.finishPreviewDecode = () => decode().then(resolve);
    });
  });
  await page.locator("#projects-grid article").nth(1).locator("button").click();
  await expect(page.locator("#modal-preview-image")).toBeHidden();
  await page.evaluate(() => window.finishPreviewDecode());
  await expect(page.locator("#modal-preview-image")).toBeVisible();
  await expect(page.locator("#modal-preview-image")).toHaveAttribute("src", /sortlab-demo/);
});

test("navigation reliability: Escape closes an open mobile menu", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const toggle = page.locator(".nav-toggle");
  const nav = page.locator("#nav-list");
  await toggle.click();
  await expect(nav).toBeVisible();
  await nav.locator("a").first().focus();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(nav).toBeHidden();
});

test("navigation reliability: clicking outside the mobile menu dismisses it", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const toggle = page.locator(".nav-toggle");
  const nav = page.locator("#nav-list");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.mouse.click(4, 800);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
});

test("navigation reliability: a breakpoint change clears the previous mobile menu state", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const toggle = page.locator(".nav-toggle");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.setViewportSize({ width: 1024, height: 900 });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#nav-list")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator("#nav-list")).toBeHidden();
});

test("navigation reliability: only the current section link carries aria-current", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  const contact = page.locator('#nav-list a[href="#contact"]');
  const career = page.locator('#nav-list a[href="#career"]');
  await career.click();
  await expect(career).toHaveAttribute("aria-current", "location");
  await expect(page.locator("#nav-list a[aria-current]")).toHaveCount(1);
  await contact.click();
  await expect(contact).toHaveAttribute("aria-current", "location");
  await expect(career).not.toHaveAttribute("aria-current", "location");
  await expect(page.locator("#nav-list a[aria-current]")).toHaveCount(1);
});

test("navigation reliability: a missing target retains normal link handling", async ({ page }) => {
  const cancelled = await page.locator('#nav-list a[href="#career"]').evaluate((link) => {
    link.setAttribute("href", "#missing-regression-fixture");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    return !link.dispatchEvent(click);
  });

  expect(cancelled).toBe(false);
  await expect(page).toHaveURL(/#missing-regression-fixture$/);
  await expect(page.locator('#nav-list a[href="#missing-regression-fixture"]')).toHaveCount(1);
});

test("navigation reliability: the translated mobile menu label reflects its action", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator("#language-menu-button").click();
  await page.locator('#language-menu [data-lang="en"]').press("Enter");
  const toggle = page.locator(".nav-toggle");
  await expect(toggle).toHaveAccessibleName("Open menu");
  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Close menu");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAccessibleName("Open menu");
});

test("navigation reliability: activating a mobile link focuses its destination", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const toggle = page.locator(".nav-toggle");
  await toggle.press("Enter");
  const career = page.locator('#nav-list a[href="#career"]');
  await career.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#career")).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/#career$/);
});
