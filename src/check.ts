import { refs, texts, books, type Project, type Item } from "./model";
export const byDate = (a: Item, b: Item) =>
  b.modified.localeCompare(a.modified);
export function edges(items: Item[]) {
  const out: {
    a: string;
    b: string;
    label: string;
    seq: boolean;
    link?: Item;
  }[] = [];
  for (const i of items) {
    function push(
      a: string,
      b: string,
      label: string,
      seq = true,
      link?: Item,
    ) {
      if (a && b) out.push({ a, b, label, seq, link });
    }
    if (i.kind === 5)
      push(i.fromId, i.toId, i.custom || i.relation, i.sequence, i);
    push(i.id, i.nextId, "Продолжение");
    if (
      i.previousId &&
      !items.some((x) => x.id === i.previousId && x.nextId === i.id)
    )
      push(i.previousId, i.id, "Продолжение");
    i.articleIds.forEach((a) => push(i.id, a, "Состав", false));
    i.choices.forEach((c) => push(i.id, c.eventId, "Выбор", false));
  }
  return out;
}
export function check(p: Project) {
  const errors: { i: Item; msg: string; warn: boolean }[] = [];
  const map = new Map(p.items.map((i) => [i.id, i]));
  const graph = new Map<string, string[]>();
  for (const e of edges(p.items))
    if (e.seq) graph.set(e.a, [...(graph.get(e.a) || []), e.b]);
  const stack = new Set<string>(),
    done = new Set<string>(),
    cycles = new Set<string>();
  function visit(id: string) {
    if (stack.has(id)) {
      [...stack].slice([...stack].indexOf(id)).forEach((v) => cycles.add(v));
      return;
    }
    if (done.has(id)) return;
    stack.add(id);
    graph.get(id)?.forEach(visit);
    stack.delete(id);
    done.add(id);
  }
  graph.forEach((_, id) => visit(id));
  for (const i of p.items) {
    const err = (msg: string, warn = false) => errors.push({ i, msg, warn });
    if (map.get(i.id) !== i || i.id === p.id) err("Дублирующийся UUID");
    if (cycles.has(i.id)) err("Цикл обязательных переходов");
    if (!i.name.trim()) err("Нет названия");
    if ([0, 2, 3].includes(i.kind) && !i.title.ru.trim())
      err("Нет заголовка RU");
    if ([0, 3, 4].includes(i.kind) && !i.body.ru.trim()) err("Нет текста RU");
    if (
      texts(i).some(
        ([, v]) =>
          !v.en.trim() || !v.ru.trim() || (v.verified && v.verified !== v.ru),
      )
    )
      err("Проверьте перевод", true);
    const types: Record<string, number> = {
      articleIds: 0,
      previousId: 0,
      nextId: 0,
      eventId: 3,
    };
    const dict: Record<string, number[]> = {
      cityId: [0],
      locationId: [1],
      speakerId: [2],
      stationId: [3],
      programId: [4],
      currencyId: [5, 6],
      categoryId: [i.kind === 3 ? 8 : i.kind === 4 ? 14 : 9],
      triggerId: [10],
      typeId: [12, 13],
    };
    for (const { field, id } of refs(i)) {
      const x = map.get(id);
      if (!x) err("Нет объекта " + field + " • " + id);
      else if (
        (field in types && x.kind !== types[field]) ||
        (field in dict &&
          (x.kind !== 6 || !dict[field].some((n) => books[n] === x.book))) ||
        (["fromId", "toId"].includes(field) && x.kind > 4)
      )
        err("Неверный тип ссылки " + field);
    }
    if (
      i.kind === 5 &&
      (!i.fromId ||
        !i.toId ||
        i.fromId === i.toId ||
        (i.relation === "Другой" && !i.custom))
    )
      err("Проверьте связь");
    if (i.kind === 0) {
      if (i.role === "Самостоятельная" && (i.nextId || i.previousId))
        err("Самостоятельная статья содержит переход");
      if (
        (i.role === "Продолжение" && !i.previousId) ||
        (i.role === "Начало" && !i.nextId)
      )
        err("Не указана связанная статья");
      if (
        i.nextId &&
        (!Number.isInteger(i.delay) ||
          +i.delay < 1 ||
          (i.random && (!Number.isInteger(i.until) || +i.until < +i.delay)))
      )
        err("Неверный интервал");
    }
    if (
      i.kind === 1 &&
      (i.articleIds.includes("") ||
        i.articleIds.filter(Boolean).length < 3 ||
        (!i.pool && i.articleIds.length !== 3) ||
        new Set(i.articleIds).size !== i.articleIds.length)
    )
      err("Нужно три разных статьи или пул из трёх и более");
    if (
      (i.kind === 2 && !i.lines.length) ||
      i.lines.some((l) => !l.speakerId || !l.text.ru.trim())
    )
      err("Заполните реплики и говорящих");
    if (i.kind === 4 && !i.speakerId) err("Нет персонажа");
    if (
      i.kind === 3 &&
      (!i.choices.length ||
        i.choices.some((c) => !c.label.ru.trim() || !c.result.ru.trim()))
    )
      err("Заполните варианты и результаты");
    if (
      [i.chance, ...i.choices.map((c) => c.chance)].some(
        (v) => +v < 0 || +v > 100,
      )
    )
      err("Вероятность вне 0–100");
    if (
      i.impact !== "Без влияния" &&
      (!i.rates.length ||
        i.rates.some(
          (r) =>
            !r.currencyId ||
            r.amount === "" ||
            r.amount < 0 ||
            (r.range && (r.max === "" || r.max < r.amount)),
        ))
    )
      err("Проверьте параметры курса");
    for (const g of [
      i.conditions,
      ...i.choices.map((c) => c.conditions),
    ].flatMap((c) => c.groups))
      if (!g.rules.length || g.rules.some((r) => !r.typeId))
        err("Не задано условие");
    if (
      i.choices.some((c) => [...c.success, ...c.failure].some((r) => !r.typeId))
    )
      err("Не задан тип последствия");
  }
  return errors;
}
