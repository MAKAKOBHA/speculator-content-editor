import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from "lucide-react";
import {
  books,
  make,
  uuid,
  now,
  kinds,
  single,
  statuses,
  econ,
  links,
  newChoice,
  newRate,
  newRule,
  texts,
  blank,
  type Local,
  type Item,
  type Conditions,
  type Rule,
} from "./model";
import { Icon, Badge, fmt, type Props } from "./Home";
import { byDate, check } from "./check";
export type Edit = Props & {
  put: (i: Item) => void;
  del: (i: Item) => void;
  add: (k: number, i?: Item) => void;
};
export function Library({ p, k, open, go, add }: Edit & { k: number }) {
  const [q, query] = useState(""),
    [status, set] = useState(""),
    [book, choose] = useState<Item["book"]>(books[0]),
    [city, region] = useState(""),
    [sort, order] = useState("Дата изменения");
  const list = p.items
    .filter(
      (i) =>
        i.kind === k &&
        (k !== 6 || i.book === book) &&
        (!city || i.cityId === city) &&
        (!status || i.status === status) &&
        JSON.stringify(i).toLowerCase().includes(q.toLowerCase()),
    )
    .sort(
      sort === "Название"
        ? (a, b) => a.name.localeCompare(b.name)
        : sort === "Дата создания"
          ? (a, b) => b.created.localeCompare(a.created)
          : byDate,
    );
  return (
    <>
      <div className="flex">
        <h2 className="grow">{k <= 1 ? "Газетные выпуски" : kinds[k]}</h2>
        <button className="primary" onClick={() => add(k, make(k, "", book))}>
          <Plus />
          {single[k]}
        </button>
      </div>
      {k <= 1 && (
        <div className="flex">
          {[0, 1].map((j) => (
            <button
              key={j}
              className={j === k ? "active" : ""}
              onClick={() => go(j)}
            >
              {kinds[j]}
            </button>
          ))}
        </div>
      )}
      <div className="flex filters">
        {k === 6 && (
          <select
            value={book}
            onChange={(e) => choose(e.target.value as Item["book"])}
          >
            {books.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        )}
        <input
          placeholder="Поиск…"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        <select value={status} onChange={(e) => set(e.target.value)}>
          <option value="">Все статусы</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {k !== 6 && (
          <select value={city} onChange={(e) => region(e.target.value)}>
            <option value="">Все города</option>
            {p.items
              .filter((i) => i.kind === 6 && i.book === books[0])
              .map((i) => (
                <option value={i.id} key={i.id}>
                  {i.name}
                </option>
              ))}
          </select>
        )}
        <select value={sort} onChange={(e) => order(e.target.value)}>
          {["Дата изменения", "Дата создания", "Название"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <section className="panel">
        {list.map((i) => (
          <button className="row" key={i.id} onClick={() => open(i)}>
            <Icon k={k} />
            <span className="grow">
              {i.name || "Без названия"}
              <small>{i.title.ru || i.tags}</small>
            </span>
            <Badge i={i} />
            <time>{fmt(i.modified)}</time>
          </button>
        ))}
        {!list.length && <p>Записей нет</p>}
      </section>
    </>
  );
}
export function Editor({
  p,
  item,
  put,
  del,
  open,
  go,
  add,
  embedded = false,
}: Edit & { item: Item; embedded?: boolean }) {
  const i = structuredClone(item),
    k = i.kind;
  const commit = () => put(i);
  const dict = (...ns: number[]) =>
    p.items.filter((v) => v.kind === 6 && ns.some((n) => v.book === books[n]));
  const content = p.items.filter((v) => v.kind < 5 && v.id !== i.id);
  const articles = content.filter((v) => v.kind === 0);
  function field(
    obj: object,
    key: string,
    label: string,
    mode:
      | "text"
      | "area"
      | "number"
      | "check"
      | readonly string[]
      | Item[] = "text",
  ) {
    const o = obj as Record<string, string | number | boolean>;
    const v = o[key] ?? "";
    function change(x: string | boolean) {
      if (mode === "number" && !Number.isFinite(Number(x))) return;
      if (obj === i && key === "role" && x !== "Продолжение" && i.previousId) {
        if (!confirm("Убрать ссылку на предыдущую статью?")) return;
        i.previousId = "";
      }
      if (obj === i && key === "nextId" && x && i.role === "Самостоятельная")
        i.role = "Начало";
      if (obj === i.articleIds)
        while (i.articleIds.length < Number(key)) i.articleIds.push("");
      o[key] = mode === "number" && x !== "" ? Number(x) : x;
      commit();
    }
    if (mode === "check")
      return (
        <label className="check">
          <input
            type="checkbox"
            checked={!!v}
            onChange={(e) => change(e.target.checked)}
          />{" "}
          {label}
        </label>
      );
    const props = {
      "aria-label": label,
      value: String(v),
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => change(e.target.value),
    };
    return (
      <label>
        {label}
        {typeof mode !== "string" ? (
          <select {...props}>
            <option value="" disabled={typeof mode[0] === "string"}>
              —
            </option>
            {mode.map((x) =>
              typeof x === "string" ? (
                <option key={x}>{x}</option>
              ) : x.status !== "Архив" || v === x.id ? (
                <option value={x.id} key={x.id}>
                  {x.name || x.id} · {x.kind === 6 ? x.book : single[x.kind]}
                </option>
              ) : null,
            )}
          </select>
        ) : mode === "area" ? (
          <>
            <textarea {...props} />
            <small>
              {String(v).length} зн. · {String(v).match(/\S+/g)?.length || 0}{" "}
              сл.
            </small>
          </>
        ) : (
          <input {...props} type={mode} step="any" />
        )}
      </label>
    );
  }
  const f = (key: keyof Item, label: string, m?: Parameters<typeof field>[3]) =>
    field(i, key, label, m);
  const local = (v: Local, label: string, long = false) => (
    <div className="grid">
      {field(v, "ru", label + " RU", long ? "area" : "text")}
      {field(v, "en", label + " EN", long ? "area" : "text")}
    </div>
  );
  function rows<T>(
    arr: T[],
    name: string,
    makeRow: () => T,
    render: (v: T, j: number) => ReactNode,
  ) {
    function move(from: number, to: number) {
      arr.splice(to, 0, arr.splice(from, 1)[0]);
      commit();
    }
    return (
      <div className="stack">
        {arr.map((v, j) => (
          <section
            className="sub"
            key={j}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const data = e.dataTransfer.getData("studio");
              if (data.startsWith(name + "#")) {
                const a = Number(data.split("#")[1]);
                if (a >= 0 && a < arr.length) move(a, j);
              }
            }}
          >
            <div className="flex">
              <b
                className="grow"
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("studio", name + "#" + j)
                }
              >
                <GripVertical size={14} />
                {name} {j + 1}
              </b>
              <button title="Выше" disabled={!j} onClick={() => move(j, j - 1)}>
                <ArrowUp />
              </button>
              <button
                title="Ниже"
                disabled={j === arr.length - 1}
                onClick={() => move(j, j + 1)}
              >
                <ArrowDown />
              </button>
              <button
                title="Дублировать"
                onClick={() => {
                  arr.splice(j + 1, 0, structuredClone(v));
                  commit();
                }}
              >
                <Copy />
              </button>
              <button
                title="Удалить"
                onClick={() => {
                  if (confirm("Удалить строку?")) {
                    arr.splice(j, 1);
                    commit();
                  }
                }}
              >
                <Trash2 />
              </button>
            </div>
            {render(v, j)}
          </section>
        ))}
        <button
          onClick={() => {
            arr.push(makeRow());
            commit();
          }}
        >
          <Plus />
          {name}
        </button>
      </div>
    );
  }
  const extra = (r: Rule["extra"]) =>
    rows(
      r,
      "Параметр",
      () => ({ key: "", value: "" }),
      (x) => (
        <div className="grid">
          {field(x, "key", "Ключ")}
          {field(x, "value", "Значение")}
        </div>
      ),
    );
  const rules = (r: Rule[], cond = false) =>
    rows(r, cond ? "Условие" : "Последствие", newRule, (v) => (
      <>
        <div className="grid">
          {field(v, "typeId", "Тип", dict(cond ? 12 : 13))}
          {field(
            v,
            "targetId",
            "Объект",
            p.items.filter((x) => x.id !== i.id),
          )}
          {cond &&
            field(v, "operator", "Сравнение", ["=", "≠", ">", "<", "≥", "≤"])}
          {field(v, "value", "Значение")}
        </div>
        {extra(v.extra)}
      </>
    ));
  const conditions = (c: Conditions) => (
    <details>
      <summary>Условия · {c.groups.length} групп</summary>
      {field(c, "logic", "Объединение групп", ["И", "ИЛИ"])}
      {rows(
        c.groups,
        "Группа",
        () => ({ logic: "И", rules: [newRule()] }),
        (v) => (
          <>
            {field(v, "logic", "Связка", ["И", "ИЛИ"])}
            {rules(v.rules, true)}
          </>
        ),
      )}
    </details>
  );
  const lookup = (id: string) => p.items.find((v) => v.id === id);
  const name = (id: string) => lookup(id)?.name || "—";
  const [lang, setLang] = useState<"ru" | "en">("ru");
  const linked = p.items.filter((v) => v.fromId === i.id || v.toId === i.id);
  const [offset, setOffset] = useState(0);
  const problems = embedded ? [] : check(p).filter((v) => v.i.id === i.id);
  return (
    <>
      {!embedded && (
        <div className="flex">
          <button onClick={() => go(k)}>
            <ArrowLeft />
            {kinds[k]}
          </button>
          <div className="grow" />
          <button
            title="Дублировать"
            onClick={() =>
              add(k, {
                ...i,
                id: uuid(),
                created: now(),
                name: i.name + " • копия",
                x: null,
                y: null,
              })
            }
          >
            <Copy />
          </button>
          <button className="danger" title="Удалить" onClick={() => del(item)}>
            <Trash2 />
          </button>
        </div>
      )}
      <div className={embedded ? "embedded" : "edit"}>
        <section className="panel form">
          {!embedded && <h2>{k === 6 ? i.book : single[k]}</h2>}
          <div className="grid">
            {f("name", "Внутреннее название")}
            {f("status", "Статус", statuses)}
            {!embedded && k < 6 && f("cityId", "Город (— все)", dict(0))}
            {!embedded &&
              (k === 3 || k === 4) &&
              f("locationId", "Локация", dict(1))}
            {!embedded &&
              [0, 3, 4].includes(k) &&
              f(
                "categoryId",
                "Категория",
                dict(k === 0 ? 9 : k === 3 ? 8 : 14),
              )}
            {k === 4 && (
              <>
                {!embedded && f("speakerId", "Персонаж", dict(2))}
                {f("triggerId", "Триггер", dict(10))}
                {f("priority", "Приоритет", "number")}
              </>
            )}
          </div>
          {!embedded &&
            local(
              i.title,
              k === 2
                ? "Название передачи"
                : k === 6
                  ? "Название"
                  : "Заголовок",
            )}
          {!embedded &&
            [0, 3, 4].includes(k) &&
            local(
              i.body,
              ["Основной текст", "", "", "Описание", "Реплика"][k],
              true,
            )}
          {k === 0 && (
            <>
              <h3>Цепочка публикаций</h3>
              <div className="grid">
                {f("role", "Роль", [
                  "Самостоятельная",
                  "Начало",
                  "Продолжение",
                ])}
                {i.role === "Продолжение" &&
                  f("previousId", "Предыдущая статья", articles)}
                {f("nextId", "Следующая статья", articles)}
                {i.nextId && (
                  <>
                    {f("anchor", "Точка отсчёта", [
                      "Фактическая публикация",
                      "Плановая публикация",
                    ])}
                    {f("random", "Случайный интервал", "check")}
                    {f("delay", "Через выпусков (1 — следующий)", "number")}
                    {i.random && f("until", "Максимум выпусков", "number")}
                  </>
                )}
              </div>
            </>
          )}
          {!embedded && k === 1 && (
            <>
              {f("pool", "Пул для процедурного выпуска", "check")}
              {i.pool && i.articleIds.length > 20 && (
                <div className="flex">
                  <button
                    disabled={offset === 0}
                    onClick={() => setOffset(offset - 20)}
                  >
                    Назад
                  </button>
                  {offset + 1}–{Math.min(offset + 20, i.articleIds.length)} из{" "}
                  {i.articleIds.length}
                  <button
                    disabled={offset + 20 >= i.articleIds.length}
                    onClick={() => setOffset(offset + 20)}
                  >
                    Далее
                  </button>
                </div>
              )}
              {Array.from(
                { length: i.pool ? Math.max(3, i.articleIds.length) : 3 },
                (_, j) => j,
              )
                .slice(i.pool ? offset : 0, (i.pool ? offset : 0) + 20)
                .map((j) => (
                  <div key={j}>
                    {field(
                      i.articleIds,
                      String(j),
                      "Статья " + (j + 1),
                      articles,
                    )}
                    {i.pool && j >= 3 && (
                      <button
                        onClick={() => {
                          i.articleIds.splice(j, 1);
                          if (offset >= i.articleIds.length)
                            setOffset(Math.max(0, offset - 20));
                          commit();
                        }}
                      >
                        Убрать
                      </button>
                    )}
                  </div>
                ))}
              {i.pool && (
                <button
                  onClick={() => {
                    setOffset(Math.floor(i.articleIds.length / 20) * 20);
                    i.articleIds.push("");
                    commit();
                  }}
                >
                  Добавить статью
                </button>
              )}
              {!i.pool && i.articleIds.length > 3 && (
                <button
                  onClick={() => {
                    if (confirm("Оставить первые три статьи?")) {
                      i.articleIds.length = 3;
                      commit();
                    }
                  }}
                >
                  Оставить три
                </button>
              )}
            </>
          )}
          {k === 2 && (
            <div className="grid">
              {!embedded && f("stationId", "Радиостанция", dict(3))}
              {f("programId", "Передача", dict(4))}
              {f("format", "Тип передачи")}
              {f("time", "Время трансляции")}
              {f("reruns", "Повторные трансляции")}
            </div>
          )}
          {(k === 2 || k === 4) && (
            <>
              <h3>Диалог</h3>
              {rows(
                i.lines,
                "Реплика",
                () => ({ speakerId: "", text: blank(), notes: "" }),
                (l) => (
                  <>
                    {field(l, "speakerId", "Говорящий", dict(2))}
                    {!embedded && local(l.text, "Текст", true)}
                    {field(l, "notes", "Заметки")}
                  </>
                ),
              )}
            </>
          )}
          {k === 3 && (
            <>
              <div className="grid">
                {f("chance", "Вероятность, %", "number")}
                {f("time", "Ограничения по времени")}
              </div>
              <h3>Действия игрока</h3>
              {rows(i.choices, "Вариант", newChoice, (c) => (
                <>
                  {!embedded && local(c.label, "Кнопка")}
                  {!embedded && local(c.result, "Результат", true)}
                  {conditions(c.conditions)}
                  {field(c, "chance", "Шанс успеха, %", "number")}
                  <h4>Успех</h4>
                  {rules(c.success)}
                  <h4>Неудача</h4>
                  {rules(c.failure)}
                  {field(
                    c,
                    "eventId",
                    "Следующее событие",
                    content.filter((v) => v.kind === 3),
                  )}
                </>
              ))}
            </>
          )}
          {(k === 0 || k === 2) && (
            <>
              <h3>Валютные курсы</h3>
              {f("impact", "Влияние", k === 0 ? econ.slice(0, 2) : econ)}
              {i.impact !== econ[0] &&
                rows(i.rates, "Изменение курса", newRate, (r) => (
                  <>
                    <div className="grid">
                      {field(r, "currencyId", "Валюта или пара", dict(5, 6))}
                      {field(r, "direction", "Направление", [
                        "Рост",
                        "Снижение",
                      ])}
                      {field(r, "range", "Диапазон", "check")}
                      {field(
                        r,
                        "amount",
                        r.range ? "От" : "Величина",
                        "number",
                      )}
                      {r.range && field(r, "max", "До", "number")}
                      {field(r, "when", "Момент применения")}
                    </div>
                    {extra(r.extra)}
                  </>
                ))}
            </>
          )}
          {k === 5 && (
            <>
              <div className="grid">
                {f("fromId", "Источник", content)}
                {f("toId", "Цель", content)}
                <label>
                  Тип связи
                  <select
                    value={i.relation}
                    onChange={(e) => {
                      i.relation = e.target.value;
                      i.sequence = links.indexOf(i.relation) < 2;
                      i.custom = "";
                      commit();
                    }}
                  >
                    {links.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                {i.relation === "Другой" && f("custom", "Свой тип")}
                {f("sequence", "Обязательная последовательность", "check")}
              </div>
            </>
          )}
          {k < 6 && conditions(i.conditions)}
          {k < 5 && f("repeat", "Повторяемость")}
          {f("tags", "Теги")}
          {f("notes", "Заметки разработчика", "area")}
          {!embedded && (
            <small>
              {i.id} · Создано {fmt(i.created)} · Изменено {fmt(i.modified)}
            </small>
          )}
        </section>
        {!embedded && (
          <div className="stack">
            {k < 5 && (
              <section className="panel preview">
                <header>
                  Предпросмотр
                  <button onClick={() => setLang(lang === "ru" ? "en" : "ru")}>
                    {lang.toUpperCase()}
                  </button>
                </header>
                {k === 1 ? (
                  <div className="paper">
                    <h2>{i.title[lang] || "Speculator"}</h2>
                    {i.articleIds.slice(0, 3).map((id, j) => (
                      <div key={j}>
                        <h3>{lookup(id)?.title[lang]}</h3>
                        <p>{lookup(id)?.body[lang]}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <h3>{i.title[lang]}</h3>
                    <p>{i.body[lang]}</p>
                    {i.lines.map((l, j) => (
                      <p key={j}>
                        <b>{name(l.speakerId)}</b> · {l.text[lang]}
                      </p>
                    ))}
                    {i.choices.map((c, j) => (
                      <p key={j}>
                        <b>{c.label[lang]}</b> → {c.result[lang]}
                      </p>
                    ))}
                  </>
                )}
              </section>
            )}
            {k < 5 && (
              <section className="panel">
                <header>Сюжетные связи</header>
                {linked.map((l) => (
                  <button key={l.id} onClick={() => open(l)}>
                    {name(l.fromId)} → {name(l.toId)}
                  </button>
                ))}
                <button
                  onClick={() =>
                    add(5, { ...make(5, i.name + " → …"), fromId: i.id })
                  }
                >
                  <Plus />
                  Связь
                </button>
              </section>
            )}
            {problems.length > 0 && (
              <section className="panel">
                {problems.map((e, j) => (
                  <p key={j}>
                    {e.warn ? "⚠" : "⛔"} {e.msg}
                  </p>
                ))}
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
export function Translation({ p, put, open }: Edit) {
  const [filter, set] = useState("Все"),
    [q, query] = useState(""),
    [status, choose] = useState("");
  return (
    <>
      <h2>Локализация</h2>
      <div className="flex filters">
        <input
          placeholder="Поиск…"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        <select value={filter} onChange={(e) => set(e.target.value)}>
          {[
            "Все",
            "Нет перевода",
            "Оригинал изменён",
            "На проверке",
            "Проверено",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => choose(e.target.value)}>
          <option value="">Все статусы материалов</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {[...p.items]
        .sort(
          (a, b) =>
            a.kind - b.kind ||
            a.created.localeCompare(b.created) ||
            a.id.localeCompare(b.id),
        )
        .flatMap((item) => {
          return texts(item).map(([key, v]) => {
            const state = !v.en.trim()
              ? "Нет перевода"
              : !v.verified
                ? "На проверке"
                : v.verified === v.ru
                  ? "Проверено"
                  : "Оригинал изменён";
            if (
              (filter !== "Все" && filter !== state) ||
              (status && status !== item.status) ||
              !(item.name + v.ru + v.en).toLowerCase().includes(q.toLowerCase())
            )
              return null;
            function change(en: string, verified = "") {
              const i = structuredClone(item);
              Object.assign(texts(i).find(([s]) => s === key)![1], {
                en,
                verified,
              });
              put(i);
            }
            return (
              <section className="panel trans" key={item.id + key}>
                <div className="flex">
                  <button onClick={() => open(item)}>
                    {single[item.kind]} · {item.name} · {key}
                  </button>
                  <small>{state}</small>
                  <button
                    disabled={!v.en.trim() || !v.ru}
                    onClick={() =>
                      change(v.en, state === "Проверено" ? "" : v.ru)
                    }
                  >
                    {state === "Проверено" ? "Снять отметку" : "Проверено ✓"}
                  </button>
                </div>
                <div className="grid">
                  <p>{v.ru}</p>
                  <textarea
                    placeholder="English"
                    value={v.en}
                    onChange={(e) => change(e.target.value)}
                  />
                </div>
              </section>
            );
          });
        })}
    </>
  );
}
