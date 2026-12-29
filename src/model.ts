import { z } from "zod";
export const kinds = [
  "Статьи",
  "Выпуски",
  "Радиоэфиры",
  "События",
  "Реплики NPC",
  "Сюжетные связи",
  "Справочники",
] as const;
export const single = [
  "Статья",
  "Выпуск",
  "Радиоэфир",
  "Событие",
  "Реплика NPC",
  "Связь",
  "Запись",
];
export const statuses = [
  "Черновик",
  "В работе",
  "На проверке",
  "Готово",
  "Архив",
] as const;
export const books = [
  "Города",
  "Локации",
  "Персонажи",
  "Радиостанции",
  "Радиопередачи",
  "Валюты",
  "Валютные пары",
  "Предметы",
  "Категории событий",
  "Категории новостей",
  "Триггеры NPC",
  "Сюжетные флаги",
  "Типы условий",
  "Типы последствий",
  "Категории NPC",
] as const;
export const links = [
  "Продолжение",
  "Предварительное условие",
  "Реакция",
  "Альтернативное развитие",
  "Взаимоисключение",
  "Информационная связь",
  "Другой",
];
export const econ = [
  "Без влияния",
  "Инициирует изменение",
  "Сообщает о будущем",
  "Сообщает о прошлом",
  "Недостоверная информация",
];
export const uuid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
const s = z.string(),
  id = z.uuid(),
  ref = z.union([id, z.literal("")]),
  num = z.union([z.number(), z.literal("")]),
  date = z.iso.datetime();
const localized = z.strictObject({ ru: s, en: s, verified: s });
export const blank = (ru = "", en = "") => ({ ru, en, verified: "" });
export type Local = z.infer<typeof localized>;
const rule = z.strictObject({
  typeId: ref,
  targetId: ref,
  operator: s,
  value: s,
  extra: z.array(z.strictObject({ key: s, value: s })),
});
export const newRule = (): Rule => ({
  typeId: "",
  targetId: "",
  operator: "=",
  value: "",
  extra: [],
});
export type Rule = z.infer<typeof rule>;
const logic = z.enum(["И", "ИЛИ"]);
const conditions = z.strictObject({
  logic,
  groups: z.array(z.strictObject({ logic, rules: z.array(rule) })),
});
export type Conditions = z.infer<typeof conditions>;
const empty = (): Conditions => ({ logic: "И", groups: [] });
const choice = z.strictObject({
  label: localized,
  result: localized,
  conditions,
  chance: num,
  success: z.array(rule),
  failure: z.array(rule),
  eventId: ref,
});
export const newChoice = (): z.infer<typeof choice> => ({
  label: blank(),
  result: blank(),
  conditions: empty(),
  chance: "",
  success: [],
  failure: [],
  eventId: "",
});
const rate = z.strictObject({
  currencyId: ref,
  direction: z.enum(["Рост", "Снижение"]),
  range: z.boolean(),
  amount: num,
  max: num,
  when: s,
  extra: rule.shape.extra,
});
export const newRate = (): z.infer<typeof rate> => ({
  currencyId: "",
  direction: "Рост",
  range: false,
  amount: "",
  max: "",
  when: "",
  extra: [],
});
const line = z.strictObject({ speakerId: ref, text: localized, notes: s });
const item = z.strictObject({
  id,
  name: s,
  kind: z.number().int().min(0).max(6),
  created: date,
  modified: date,
  status: z.enum(statuses),
  tags: s,
  notes: s,
  cityId: ref,
  locationId: ref,
  categoryId: ref,
  title: localized,
  body: localized,
  book: z.enum(books),
  conditions,
  repeat: s,
  impact: z.enum(econ as [string, ...string[]]),
  rates: z.array(rate),
  role: z.enum(["Самостоятельная", "Начало", "Продолжение"]),
  previousId: ref,
  nextId: ref,
  delay: num,
  random: z.boolean(),
  until: num,
  anchor: s,
  pool: z.boolean(),
  articleIds: z.array(ref),
  stationId: ref,
  programId: ref,
  format: s,
  time: s,
  reruns: s,
  lines: z.array(line),
  chance: num,
  choices: z.array(choice),
  speakerId: ref,
  triggerId: ref,
  priority: num,
  fromId: ref,
  toId: ref,
  relation: z.enum(links as [string, ...string[]]),
  custom: s,
  sequence: z.boolean(),
  x: z.number().nullable(),
  y: z.number().nullable(),
});
export type Item = z.infer<typeof item>;
export function make(
  kind: number,
  name = "",
  book: Item["book"] = books[0],
): Item {
  return {
    id: uuid(),
    kind,
    name,
    book,
    created: now(),
    modified: now(),
    status: "Черновик",
    tags: "",
    notes: "",
    cityId: "",
    locationId: "",
    categoryId: "",
    title: blank(),
    body: blank(),
    conditions: empty(),
    repeat: "",
    impact: econ[0],
    rates: [],
    role: "Самостоятельная",
    previousId: "",
    nextId: "",
    delay: 1,
    random: false,
    until: 2,
    anchor: "Фактическая публикация",
    pool: false,
    articleIds: [],
    stationId: "",
    programId: "",
    format: "",
    time: "",
    reruns: "",
    lines: [],
    chance: "",
    choices: kind === 3 ? [newChoice(), newChoice()] : [],
    speakerId: "",
    triggerId: "",
    priority: 0,
    fromId: "",
    toId: "",
    relation: links[0],
    custom: "",
    sequence: true,
    x: null,
    y: null,
  };
}
const schema = z.strictObject({
  schemaVersion: z.literal(1),
  id,
  name: s.refine((v) => !!v.trim()),
  created: date,
  modified: date,
  settings: z.strictObject({ dark: z.boolean() }),
  items: z.array(item),
});
export type Project = z.infer<typeof schema>;
export function create(name: string): Project {
  const items: Item[] = [];
  function seed(i: number, names: string) {
    for (const name of names.split("|"))
      items.push({
        ...make(6, name, books[i]),
        title: blank(name),
        status: "Готово",
      });
  }
  seed(0, "Дул|Врелей|Зровер|Убежище");
  seed(
    12,
    "Город|Локация|Время суток|Есть предмет|Нет предмета|Деньги|Интерес полиции|Интерес ДВБУ|Есть флаг|Нет флага|Предыдущее событие|Предыдущая публикация|Другое",
  );
  seed(
    13,
    "Получить деньги|Потерять деньги|Получить предмет|Потерять предмет|Изменить время|Курс валют|Интерес полиции|Интерес ДВБУ|Слух|Сюжетный флаг|Запустить событие|Концовка|Нет последствий|Другое",
  );
  seed(
    14,
    "Приветствие|Прощание|Покупка|Отказ от покупки|Недостаточно денег|Успешная сделка|Закрытие магазина|Сюжетная реплика|Реакция на событие|Другое",
  );
  return {
    schemaVersion: 1,
    id: uuid(),
    name: name.trim(),
    created: now(),
    modified: now(),
    settings: { dark: true },
    items,
  };
}
export function texts(i: Item) {
  const result: [string, Local][] = [
    ["title", i.title],
    ["body", i.body],
  ];
  i.lines.forEach((l, n) => result.push(["lines." + n, l.text]));
  i.choices.forEach((c, n) =>
    result.push(
      ["choices." + n + ".label", c.label],
      ["choices." + n + ".result", c.result],
    ),
  );
  return result.filter(([, v]) => v.ru || v.en);
}
export function refs(i: Item) {
  const out: { field: string; id: string }[] = [];
  function visit(v: unknown, field = "") {
    if (typeof v === "string" && v && /Ids?$/.test(field))
      out.push({ field, id: v });
    else if (Array.isArray(v)) v.forEach((x) => visit(x, field));
    else if (v && typeof v === "object")
      Object.entries(v).forEach(([k, x]) => visit(x, k));
  }
  visit(i);
  return out;
}
export function parse(raw: string): Project {
  const data = JSON.parse(raw);
  if (data?.schemaVersion === 0) {
    data.schemaVersion = 1;
    data.settings ??= { dark: true };
  }
  if (data?.schemaVersion !== 1) throw Error("Неподдерживаемая версия .scp");
  const res = schema.safeParse(data);
  if (!res.success)
    throw Error("Повреждён проект • " + res.error.issues[0].path.join("."));
  const p = res.data;
  if (new Set([p.id, ...p.items.map((i) => i.id)]).size !== p.items.length + 1)
    throw Error("Дублирующиеся UUID");
  return p;
}
export function merge(p: Project, q: Project, ids: string[], replace: boolean) {
  const selected = new Set(ids);
  const source = new Map(q.items.map((i) => [i.id, i]));
  const result = new Map(p.items.map((i) => [i.id, i]));
  for (const id of selected) {
    const i = source.get(id);
    if (!i || (!replace && result.has(id))) continue;
    result.set(id, i);
    refs(i).forEach((r) => selected.add(r.id));
  }
  return parse(JSON.stringify({ ...p, items: [...result.values()] }));
}
