import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const url = process.env.URL || "http://localhost:4173";
  const errors = [];
  async function advanced(page) {
    await page.getByRole("button", { name: "Расширенный режим" }).click();
    if (!(await page.locator("aside").isVisible()))
      await page.getByRole("button", { name: "Меню", exact: true }).click();
    await page.getByRole("button", { name: "Главная" }).click();
  }
  async function load(width) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(30000);
    page.on("pageerror", (e) => {
      errors.push(e);
      console.log(e);
    });
    page.on("dialog", (d) => d.accept("Моя игра"));
    await page.goto(url);
    await page.waitForSelector("h1");
    await page.screenshot({ path: "/tmp/home" + width + ".png" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await advanced(page);
    return page;
  }
  let page = await load(1440);
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const projects = () => page.locator(".project").click();
  const fill = (name, v) => page.getByLabel(name).first().fill(v);
  const select = (name, index) =>
    page.getByLabel(name).first().selectOption({ index });
  const home = () => click("Главная");
  async function add(k, n) {
    await home();
    await click("Создать материал");
    await click(k);
    await fill("Внутреннее название", n);
  }
  async function download(name) {
    const dl = page.waitForEvent("download");
    await click(name);
    return JSON.parse(await readFile(await (await dl).path(), "utf8"));
  }
  async function scp() {
    await page.locator(".outline").click();
    return download("Полный проект .scp");
  }
  await page.locator(".outline").click();
  await click("Экспорт для игры · JSON / ZIP");
  const game = await download("JSON");
  assert.equal(game.events.length, 1);
  await page.keyboard.press("Escape");
  await projects();
  await click("Новый проект");
  for (const n of ["Первая", "Вторая", "Третья"]) {
    await add("Статья", n);
    await fill("Заголовок RU", n);
    await fill("Основной текст RU", "Тест, ёж!");
    if (n === "Вторая") {
      await select("Роль", 3);
      await select("Предыдущая статья", 1);
    }
  }
  await add("Выпуск", "№ 1");
  for (let j = 1; j <= 3; j++) await select("Статья " + j, j);
  for (const name of ["А", "Б"]) {
    await click("Справочники");
    await page.locator(".filters select").first().selectOption({ index: 2 });
    await click("Запись");
    await fill("Внутреннее название", name);
  }
  await add("Радиоэфир", "Новости");
  await fill("Название передачи RU", "Новости");
  for (let j = 0; j < 2; j++) {
    await click("Реплика");
    await page
      .getByLabel("Говорящий")
      .nth(j)
      .selectOption({ index: j + 1 });
    await page
      .getByLabel("Текст RU")
      .nth(j)
      .fill("Речь " + j);
  }
  await add("Событие", "Встреча");
  assert.equal(await page.getByLabel("Кнопка RU").count(), 2);
  await fill("Кнопка RU", "Войти");
  await add("Реплика NPC", "Диалог");
  await select("Персонаж", 1);
  await fill("Реплика RU", "Добрый день");
  await add("Связь", "Реакция");
  await select("Источник", 1);
  await select("Цель", 5);
  await page.waitForTimeout(600);
  await page.reload();
  await advanced(page);
  await page.waitForSelector("h1");
  await click("Настройки проекта");
  await click("Создать снимок");
  await page.getByText("Восстановить", { exact: true }).first().waitFor();
  await fill("Название", "Временное имя");
  await click("Восстановить");
  await page.waitForSelector("h1");
  const before = await scp();
  assert.equal(before.name, "Моя игра");
  assert.ok(before.items.some((i) => i.kind === 5 && i.fromId && i.toId));
  assert.ok(before.items.some((i) => i.previousId));
  assert.equal(before.items.find((i) => i.kind === 4).body.ru, "Добрый день");
  assert.equal(before.items.filter((i) => i.kind === 0).length, 3);
  assert.equal(before.items.find((i) => i.kind === 2).lines.length, 2);
  assert.equal(before.items.find((i) => i.kind === 1).articleIds.length, 3);
  await page.keyboard.press("Escape");
  await click("Сюжетные связи");
  await page.waitForSelector(".react-flow__node");
  page = await load(390);
  await projects();
  await page.locator("input[type=file]").setInputFiles({
    name: "test.scp",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(before)),
  });
  await click("Открыть проект");
  const after = await scp();
  assert.deepEqual(after, before);
  await page.keyboard.press("Escape");
  await page.locator(".recent .row").first().click();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  if (!process.env.URL) {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.context().setOffline(true);
    await page.reload();
    await advanced(page);
    await page.waitForSelector("h1");
    console.log("Offline reload OK");
  }
  assert.deepEqual(errors, []);
  console.log("Browser transfer OK");
} finally {
  await browser.close();
}
