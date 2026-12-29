import { create, make, blank, now, newChoice, type Item } from "./model";
export function demo() {
  const p = create("Speculator • Демо");
  const add = (k: number, n: string, en: string, city = 0) => {
    const i = make(k, n);
    i.cityId = p.items[city].id;
    i.title = blank(n, en);
    i.status = "Готово";
    p.items.push(i);
    return i;
  };
  const a = add(0, "Слухи на бирже", "Market rumours"),
    b = add(0, "Новые пошлины", "New duties"),
    c = add(0, "Ночной поезд", "Night train");
  a.body = blank(
    "У здания биржи с рассвета собираются торговцы. Все ждут объявления нового курса.",
    "Traders gather outside the exchange at dawn. Everyone is waiting for the new rate.",
  );
  b.body = blank(
    "На границе ввели сбор за провоз товаров.",
    "A levy on goods was introduced at the border.",
  );
  c.body = blank(
    "Ночной поезд прибудет по расписанию.",
    "The night train will arrive on time.",
  );
  a.role = "Начало";
  a.nextId = b.id;
  b.role = "Продолжение";
  b.previousId = a.id;
  const issue = add(1, "Выпуск № 01", "Issue 01");
  issue.articleIds = [a.id, b.id, c.id];
  const actor = make(6, "Ведущий", "Персонажи");
  actor.title = blank(actor.name, "Host");
  actor.status = "Готово";
  p.items.push(actor);
  const npc = add(4, "Разговор с торговцем", "Speaking to a trader", 1);
  npc.body = blank(
    "Слышал новости? Сегодня лучше подождать.",
    "Heard the news? Better wait today.",
  );
  npc.speakerId = actor.id;
  const r = add(2, "Утренняя сводка", "Morning report", 2);
  r.lines = [
    {
      speakerId: actor.id,
      text: blank("Доброе утро, Зровер!", "Good morning, Zrover!"),
      notes: "",
    },
  ];
  r.status = "На проверке";
  const e = add(3, "Проверка документов", "Document check", 1);
  e.body = blank("Патруль просит показать документы.");
  e.choices = ["Показать документы", "Уйти"].map((t, j) => ({
    ...newChoice(),
    label: blank(t),
    result: blank(j ? "За спиной слышится свисток." : "Путь свободен."),
  }));
  e.status = "Черновик";
  const d = add(0, "Дефицит на рынке Дула", "Shortage in Dul");
  d.body = blank(
    "К полудню прилавки городского рынка опустели. Торговцы ждут следующую поставку.",
  );
  d.status = "В работе";
  for (const [x, y] of [
    [a, r],
    [r, e],
  ]) {
    const l = add(5, x.name + " → " + y.name, "");
    l.fromId = x.id;
    l.toId = y.id;
    l.title = blank();
    l.cityId = "";
  }
  const feed: Item[] = [d, e, r, issue, npc, c, b, a];
  feed.forEach((v, j) => {
    v.created = v.modified = new Date(
      Date.now() - (j * 11 + 2) * 60000,
    ).toISOString();
  });
  p.created = feed.at(-1)!.created;
  p.modified = now();
  return p;
}
