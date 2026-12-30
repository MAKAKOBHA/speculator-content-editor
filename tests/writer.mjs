import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
const url = process.env.URL || "http://localhost:4173";
async function load(width) {
  const p = await b.newPage({ viewport: { width, height: 850 } });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  await p.goto(url);
  await p.locator(".shelf").waitFor();
  return p;
}
try {
  let p = await load(1440);
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  const click = async (name) => button(name).click();
  const field = (name, j = 0) => p.getByLabel(name, { exact: true }).nth(j);
  const fill = (name, v, j = 0) => field(name, j).fill(v);
  const answer = (name) => p.once("dialog", (d) => d.accept(name));
  async function create(label, name, index = 0) {
    answer(name);
    await field(label, index).selectOption("new");
    await p.waitForFunction(
      ([selector, index, name]) =>
        Array.from(document.querySelectorAll("select")).filter(
          (el) => el.getAttribute("aria-label") === selector,
        )[index].selectedOptions[0].textContent === name,
      [label, index, name],
    );
  }
  async function scp() {
    const dl = p.waitForEvent("download");
    await click("Сохранить в файл");
    return JSON.parse(await readFile(await (await dl).path(), "utf8"));
  }
  async function importProject(data) {
    await click("Открыть проект");
    await p.locator("[type=file]").setInputFiles({
      name: "old.scp",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await p
      .locator(".dialog")
      .getByRole("button", { name: "Открыть проект", exact: true })
      .click();
    await p.locator(".dialog").waitFor({ state: "hidden" });
  }
  async function fits() {
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll(".sheet,.top,.shelf")).every(
            (e) => e.scrollWidth <= e.clientWidth + 1,
          ),
      ),
    );
  }
  await click("Новая статья");
  assert.equal(
    await field("Заголовок").evaluate((v) => v === document.activeElement),
    true,
  );
  await fill("Заголовок", "Рынок Дула");
  await fill("Текст статьи", "Новости города");
  await field("Город").selectOption({ label: "Дул" });
  await click("Перевод");
  await fill("Заголовок", "Market");
  await click("Русский текст");
  await field("Влияет на валютный курс").check();
  await create("Валютная пара", "Пара");
  await fill("Величина", "7");
  await field("Есть продолжение").check();
  await field("Интервал").selectOption("2");
  await click("Создать продолжение");
  await fill("Заголовок", "Новые поставки");
  await click("Предыдущая статья");
  assert.equal(await field("Заголовок").inputValue(), "Рынок Дула");
  await click("Расширенный режим");
  await fill("Момент применения", "Полночь");
  await fill("Заметки разработчика", "Скрытая заметка");
  await click("Простой режим");
  await fill("Текст статьи", "Исправлено");
  await click("Выпуски");
  await click("Новый выпуск");
  for (let j = 1; j <= 3; j++)
    await field("Статья " + j).selectOption({ index: j });
  await click("Радио");
  await click("Новый эфир");
  await create("Радиостанция", "Волна");
  await fill("Название передачи", "На волне");
  await create("Говорящий", "Анна");
  await fill("Реплика 1", "Привет");
  await click("Добавить реплику");
  await create("Говорящий", "Борис", 1);
  await fill("Реплика 2", "Да");
  await click("Выше");
  await click("Связать с материалом");
  await field("Материал").selectOption({ label: "Рынок Дула" });
  await click("Связать");
  await click("События");
  await click("Новое событие");
  assert.equal(await p.getByLabel("Текст кнопки").count(), 2);
  await fill("Название события", "Новый день");
  await fill("Текст кнопки", "Войти");
  await field("Последствие").selectOption({ label: "Получить деньги" });
  await fill("Сумма", "20");
  await click("Добавить последствие");
  await field("Последствие", 1).selectOption({ label: "Получить предмет" });
  await create("Предмет", "Часы");
  await click("Реплики NPC");
  await click("Новая реплика");
  await field("Персонаж").selectOption({ label: "Анна" });
  await field("Ситуация").selectOption({ label: "Приветствие" });
  await fill("Текст реплики", "Приветствую");
  for (let j = 1; j <= 4; j++) {
    await click("Добавить альтернативу");
    await fill("Альтернатива " + j, "Привет " + j);
  }
  await click("Справочники");
  await click("Локации");
  await click("Добавить");
  await fill("Название", "Набережная");
  await p.waitForTimeout(700);
  const data = await scp();
  const byName = (n) => data.items.find((i) => i.name === n);
  const a = byName("Рынок Дула");
  assert.equal(byName("Набережная").book, "Локации");
  assert.equal(a.title.en, "Market");
  assert.equal(a.rates[0].when, "Полночь");
  assert.equal(a.notes, "Скрытая заметка");
  assert.equal(a.delay, 2);
  assert.equal(a.nextId, byName("Новые поставки").id);
  assert.equal(byName("Новые поставки").previousId, a.id);
  assert.equal(
    data.items.filter((i) => i.kind === 4 && i.speakerId === byName("Анна").id)
      .length,
    5,
  );
  assert.equal(byName("На волне").lines[0].speakerId, byName("Борис").id);
  assert.equal(
    byName("Новый день").choices[0].success[1].targetId,
    byName("Часы").id,
  );
  assert.ok(
    data.items.some(
      (i) =>
        i.kind === 5 && i.toId === a.id && i.fromId === byName("На волне").id,
    ),
  );
  await p.reload();
  assert.deepEqual(await scp(), data);
  console.log("Writing, hidden values, autosave OK");
  p = await load(390);
  await importProject(data);
  assert.deepEqual(await scp(), data);
  for (const width of [320, 375, 430, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 810 });
    await fits();
    await click("Новая статья");
    await fits();
    if (width < 761) await click("К списку");
  }
  await p.setViewportSize({ width: 375, height: 810 });
  await click("К списку");
  for (const [section, action] of [
    ["Радио", "Новый эфир"],
    ["События", "Новое событие"],
    ["Реплики NPC", "Новая реплика"],
  ]) {
    await click("Меню");
    await click(section);
    await click(action);
    await fits();
    await click("Дополнительно");
    await fits();
    await click("К списку");
  }
  console.log("Transfer and responsive layout OK");
  if (process.env.SCP) {
    const old = JSON.parse(await readFile(process.env.SCP, "utf8"));
    p = await load(1360);
    await importProject(old);
    assert.deepEqual(await scp(), old);
    await click("Расширенный режим");
    await click("Простой режим");
    assert.deepEqual(await scp(), old);
    console.log("Existing project intact", old.items.length);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
