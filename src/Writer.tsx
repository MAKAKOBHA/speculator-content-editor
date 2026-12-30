import { memo, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Languages,
  Plus,
  Search,
  Newspaper,
  PenLine,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";
import {
  blank,
  books,
  econ,
  kinds,
  links,
  make,
  newChoice,
  newRate,
  newRule,
  now,
  single,
  uuid,
  type Local,
  type Item,
  type Rule,
  type Project,
} from "./model";
import { Editor, type Edit } from "./Editor";
import { byDate } from "./check";
import { Badge } from "./Home";

export const simpleBooks: Item["book"][] = [
  books[0],
  books[1],
  books[2],
  books[3],
  books[5],
  books[6],
  books[7],
];
const sections = [
  "Газеты",
  "Газеты",
  "Радио",
  "События",
  "Реплики NPC",
  "",
  "Справочники",
];
const actions = [
  "Новая статья",
  "Новый выпуск",
  "Новый эфир",
  "Новое событие",
  "Новая реплика",
  "",
  "Добавить",
];
export function recent(p: Project, k: number) {
  if (matchMedia("(max-width: 760px)").matches) return "";
  return (
    p.items.filter((i) => i.kind === k && i.status !== "Архив").sort(byDate)[0]
      ?.id || ""
  );
}
type Props = Edit & {
  k: number;
  item?: Item;
  batch: (...changes: Item[]) => void;
  navigate: (k: number) => void;
};
function caption(i: Item) {
  if (i.name.endsWith(" • копия")) return i.name;
  return (
    (i.kind === 4
      ? i.body.ru.slice(0, 90)
      : i.kind === 6
        ? i.name
        : i.title.ru) ||
    i.name ||
    "Без названия"
  );
}
function named(i: Item, old: Item) {
  const label = (v: Item) =>
    v.kind === 4 ? v.body.ru.trim().slice(0, 60) : v.title.ru.trim();
  if (i.kind !== 6 && (!old.name || old.name === label(old)))
    i.name = label(i) || old.name;
  return i;
}
const Entry = memo(function Entry({
  v,
  selected,
  cityName,
  onSelect,
}: {
  v: Item;
  selected: boolean;
  cityName?: string;
  onSelect: (v: Item) => void;
}) {
  return (
    <button
      className="entry"
      aria-current={selected}
      onClick={() => onSelect(v)}
    >
      <b>{caption(v)}</b>
      {v.kind !== 6 && (
        <small>
          <MapPin />
          {cityName || "Все города"}
          <Badge i={v} />
        </small>
      )}
    </button>
  );
});
export function Writer(props: Props) {
  const { p, item, k, open, go, navigate, add } = props;
  const [q, query] = useState(""),
    [archive, showArchive] = useState(false);
  const [category, choose] = useState<Item["book"]>();
  const book = item?.book ?? category;
  const dictionary = k === 6;
  const items = p.items.filter(
    (v) => v.kind === k && (!dictionary || v.book === book),
  );
  const visible = items
    .filter(
      (v) =>
        (v.status === "Архив") === archive &&
        (!q ||
          [
            v.name,
            v.title.ru,
            v.body.ru,
            v.tags,
            ...v.lines.map((l) => l.text.ru),
          ].some((t) => t.toLowerCase().includes(q.toLowerCase()))),
    )
    .sort(byDate);
  const cities = new Map(
    p.items
      .filter((i) => i.kind === 6 && i.book === books[0])
      .map((v) => [v.id, v.name]),
  );
  function create() {
    query("");
    showArchive(false);
    const record = make(k, "", book);
    if (k === 2) record.lines.push({ speakerId: "", text: blank(), notes: "" });
    add(k, record);
  }
  function back() {
    if (dictionary) choose(book);
    go(k);
  }
  return (
    <div className={"writer " + (item ? "has-record" : "")}>
      <div className="shelf">
        <div className="shelf-head">
          <h1>{sections[k]}</h1>
          {k < 2 && (
            <div className="tabs">
              {[0, 1].map((j) => (
                <button
                  key={j}
                  aria-pressed={j === k}
                  onClick={() => navigate(j)}
                >
                  {kinds[j]}
                </button>
              ))}
            </div>
          )}
          {dictionary && book && (
            <button
              onClick={() => {
                choose(undefined);
                go(6);
                query("");
              }}
            >
              <ArrowLeft />
              {book}
            </button>
          )}
          {(!dictionary || book) && (
            <>
              <button className="primary" onClick={create}>
                <Plus />
                {actions[k]}
              </button>
              <label className="find">
                <Search />
                <input
                  placeholder="Найти в списке"
                  type="search"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
              </label>
            </>
          )}
        </div>
        {dictionary && !book ? (
          simpleBooks.map((name) => (
            <button
              className="book"
              key={name}
              onClick={() => {
                choose(name);
                showArchive(false);
              }}
            >
              {name}
              <ChevronRight />
            </button>
          ))
        ) : (
          <>
            <div className="entries">
              {visible.map((v) => (
                <Entry
                  key={v.id}
                  v={v}
                  selected={item?.id === v.id}
                  cityName={cities.get(v.cityId)}
                  onSelect={open}
                />
              ))}
              {!visible.length && (
                <p>{q ? "Ничего не найдено" : "Здесь пока нет записей"}</p>
              )}
            </div>
            {(archive || items.some((v) => v.status === "Архив")) && (
              <button onClick={() => showArchive(!archive)}>
                {archive ? "Вернуться из архива" : "Архив"}
              </button>
            )}
          </>
        )}
      </div>
      {item ? (
        <Draft key={item.id} {...props} item={item} back={back} />
      ) : (
        <div className="empty-sheet">
          <PenLine />
          <p>
            {dictionary && !book
              ? "Выберите справочник"
              : items.length
                ? "Выберите материал слева"
                : "Начните с чистого листа"}
          </p>
          {(!dictionary || book) && (
            <button className="link" onClick={create}>
              <Plus />
              {actions[k]}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Draft(props: Props & { item: Item; back: () => void }) {
  const { item, p, k, batch, put, open, del, add, back } = props;
  const i = structuredClone(item);
  const [en, translate] = useState(false),
    [extra, expand] = useState(false),
    [menu, options] = useState(false);
  const lang = en ? "en" : "ru";
  const [continuation, setContinuation] = useState(false);
  const [custom, setCustom] = useState(false);
  const [addingLink, linkForm] = useState(false);
  const [relation, setRelation] = useState(links[5]);
  const [target, setTarget] = useState("");
  const [notice, warn] = useState("");
  const [lastImpact, remember] = useState(econ[1]);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!i.name)
      bodyRef.current?.querySelector<HTMLElement>("[data-writing]")?.focus();
  }, []);
  const dict = (...ns: number[]) =>
    p.items.filter((v) => v.kind === 6 && ns.some((n) => v.book === books[n]));
  const content = p.items.filter((v) => v.kind < 5 && v.id !== i.id);
  const articles = content.filter((v) => v.kind === 0);
  const lookup = (id: string) => p.items.find((v) => v.id === id);
  function commit(...more: Item[]) {
    batch(named(i, item), ...more);
  }
  function text(
    v: Local,
    label: string,
    area = false,
    placeholder = "",
    save = () => commit(),
  ) {
    const props = {
      "aria-label": label,
      "data-writing": "",
      value: v[lang],
      placeholder: en ? "English" : placeholder,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        v[lang] = e.target.value;
        if (en) v.verified = "";
        if (k === 6 && !en) i.name = v.ru;
        save();
      },
    };
    return (
      <label>
        {label}
        {area ? <textarea {...props} /> : <input {...props} />}
      </label>
    );
  }
  function pick(
    label: string,
    value: string,
    values: Item[],
    assign: (id: string) => void,
    bookIndex?: number,
    empty = "Выберите…",
  ) {
    return (
      <label>
        {label}
        <select
          aria-label={label}
          value={value}
          onChange={(e) => {
            let id = e.target.value;
            if (id === "new" && bookIndex !== undefined) {
              const name = prompt(
                "Добавить в справочник «" + books[bookIndex] + "»",
              )?.trim();
              if (!name) return;
              const existing = values.find(
                (v) =>
                  v.book === books[bookIndex] &&
                  v.status !== "Архив" &&
                  v.name.toLowerCase() === name.toLowerCase(),
              );
              if (!existing) {
                const entry = make(6, name, books[bookIndex]);
                entry.title.ru = name;
                entry.status = "Готово";
                assign(entry.id);
                commit(entry);
                return;
              }
              id = existing.id;
            }
            assign(id);
            commit();
          }}
        >
          <option value="">{empty}</option>
          {bookIndex !== undefined && (
            <option value="new">＋ Добавить · {books[bookIndex]}</option>
          )}
          {values
            .filter((v) => v.status !== "Архив" || v.id === value)
            .map((v) => (
              <option key={v.id} value={v.id}>
                {caption(v)}
              </option>
            ))}
        </select>
        {value && !lookup(value) && (
          <small className="danger">Запись не найдена. Выберите другую.</small>
        )}
      </label>
    );
  }
  function swap(index: number, offset: number) {
    const lines = i.lines;
    lines.splice(index + offset, 0, lines.splice(index, 1)[0]);
    commit();
  }
  const city = () =>
    pick("Город", i.cityId, dict(0), (id) => (i.cityId = id), 0, "Все города");
  function remove<T>(list: T[], j: number, what: string) {
    if (confirm("Удалить " + what + "?")) {
      list.splice(j, 1);
      commit();
    }
  }
  function consequence(
    v: Rule | undefined,
    c: Item["choices"][number],
    j: number,
  ) {
    const type = v && lookup(v.typeId)?.name;
    const params: Record<string, [string, number?]> = {
      "Получить деньги": ["Сумма", 5],
      "Потерять деньги": ["Сумма", 5],
      "Получить предмет": ["Количество", 7],
      "Потерять предмет": ["Количество", 7],
      "Изменить время": ["Изменение времени"],
      "Курс валют": ["Изменение курса", 6],
      "Интерес полиции": ["Изменение интереса"],
      "Интерес ДВБУ": ["Изменение интереса"],
      "Сюжетный флаг": ["Значение", 11],
      Слух: ["Слух"],
      Концовка: ["Концовка"],
    };
    const [label, book] = Object.hasOwn(params, type || "")
      ? params[type!]
      : ["Значение", undefined];
    const labels: Record<string, string> = {
      "Курс валют": "Изменить валютный курс",
      "Интерес полиции": "Изменить интерес полиции",
      "Интерес ДВБУ": "Изменить интерес ДВБУ",
    };
    return (
      <div className="controls" key={j}>
        <label>
          Последствие
          <select
            aria-label="Последствие"
            value={v?.typeId || ""}
            onChange={(e) => {
              const id = e.target.value;
              if (
                v &&
                (v.value || v.targetId || v.extra.length) &&
                !confirm("Заменить последствие и его параметры?")
              )
                return;
              if (!id) c.success.splice(j, 1);
              else c.success[j] = { ...newRule(), typeId: id };
              commit();
            }}
          >
            <option value="">
              {j ? "Убрать последствие" : "Без последствий"}
            </option>
            {dict(13)
              .filter(
                (x) =>
                  x.id === v?.typeId ||
                  (x.status !== "Архив" && x.name !== "Нет последствий"),
              )
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {Object.hasOwn(labels, x.name) ? labels[x.name] : x.name}
                </option>
              ))}
          </select>
        </label>
        {v && type && type !== "Нет последствий" && (
          <>
            {type === "Запустить событие" ? (
              pick(
                "Событие",
                v.targetId,
                content.filter((a) => a.kind === 3),
                (id) => (v.targetId = id),
              )
            ) : (
              <>
                {book !== undefined &&
                  pick(
                    (
                      {
                        5: "Валюта",
                        6: "Валютная пара",
                        7: "Предмет",
                        11: "Флаг",
                      } as Record<number, string>
                    )[book],
                    v.targetId,
                    book === 6 ? dict(5, 6) : dict(book),
                    (id) => (v.targetId = id),
                    book,
                  )}
                <label>
                  {label}
                  <input
                    value={v.value}
                    onChange={(e) => {
                      v.value = e.target.value;
                      commit();
                    }}
                  />
                </label>
              </>
            )}
          </>
        )}
        {v && (
          <button onClick={() => remove(c.success, j, "последствие")}>
            Убрать
          </button>
        )}
      </div>
    );
  }
  function continuationTo(next?: Item) {
    warn("");
    if (next) {
      const visited = new Set([i.id]);
      let cursor: Item | undefined = next;
      while (cursor) {
        if (visited.has(cursor.id)) {
          warn("Продолжение замыкает цепочку. Выберите другую статью.");
          return;
        }
        visited.add(cursor.id);
        cursor = lookup(cursor.nextId);
      }
      if (
        (next.previousId && next.previousId !== i.id) ||
        articles.some((a) => a.nextId === next.id)
      ) {
        warn("У этой статьи уже есть предыстория. Выберите другую.");
        return;
      }
    }
    const previous = lookup(i.nextId);
    if (
      previous &&
      previous.id !== next?.id &&
      !confirm("Убрать прежнюю связь? Сама статья сохранится.")
    )
      return;
    const changes: Item[] = [];
    if (previous?.previousId === i.id)
      changes.push({
        ...previous,
        previousId: "",
        role: previous.nextId ? "Начало" : "Самостоятельная",
      });
    i.nextId = next?.id || "";
    if (!i.previousId) i.role = next ? "Начало" : "Самостоятельная";
    if (next) changes.push({ ...next, role: "Продолжение", previousId: i.id });
    commit(...changes);
    setContinuation(false);
    if (next && !lookup(next.id)) open(next);
  }
  function related() {
    const connected = p.items.filter(
      (v) => v.kind === 5 && (v.fromId === i.id || v.toId === i.id),
    );
    return (
      <div className="connections">
        {connected.map((v) => {
          const other = lookup(v.fromId === i.id ? v.toId : v.fromId);
          return (
            <div className="link-line" key={v.id}>
              <button disabled={!other} onClick={() => other && open(other)}>
                {v.relation} {v.fromId === i.id ? "→" : "←"}{" "}
                {other ? caption(other) : "Материал не найден"}
              </button>
              <button onClick={() => del(v)}>Убрать связь</button>
            </div>
          );
        })}
        {!addingLink ? (
          <button className="link" onClick={() => linkForm(true)}>
            <Plus />
            Связать с материалом
          </button>
        ) : (
          <>
            <div className="controls">
              <label>
                Вид связи
                <select
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                >
                  {links.slice(0, 6).map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label>
                Материал
                <select
                  aria-label="Материал"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  <option value="">Выберите…</option>
                  {kinds.slice(0, 5).map((name, j) => (
                    <optgroup label={name} key={j}>
                      {content
                        .filter((v) => v.kind === j && v.status !== "Архив")
                        .map((v) => (
                          <option value={v.id} key={v.id}>
                            {caption(v)}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            </div>
            <button
              className="link"
              disabled={!lookup(target)}
              onClick={() => {
                const other = lookup(target)!;
                const link = make(5, caption(i) + " → " + caption(other));
                batch({
                  ...link,
                  fromId: i.id,
                  toId: target,
                  relation,
                  sequence: links.indexOf(relation) < 2,
                });
                linkForm(false);
                setTarget("");
              }}
            >
              Связать
            </button>
            <button onClick={() => linkForm(false)}>Отмена</button>
          </>
        )}
      </div>
    );
  }
  const languageButton = (
    <button aria-pressed={en} onClick={() => translate(!en)}>
      <Languages />
      {en ? "Русский текст" : "Перевод"}
    </button>
  );
  const alternatives = p.items
    .filter(
      (v) =>
        v.kind === 4 &&
        v.id !== i.id &&
        v.status !== "Архив" &&
        v.speakerId === i.speakerId &&
        v.cityId === i.cityId &&
        v.locationId === i.locationId &&
        v.triggerId === i.triggerId &&
        v.categoryId === i.categoryId,
    )
    .sort((a, b) => a.created.localeCompare(b.created));
  return (
    <div className="sheet" ref={bodyRef}>
      <div className="sheet-head">
        <button className="w-back" onClick={back}>
          <ArrowLeft />К списку
        </button>
        <span className="sheet-kind">
          {k === 0 ? <Newspaper /> : <PenLine />}
          {k === 6 ? i.book : single[k]}
        </span>
        <Badge i={i} />
        <div className="grow" />
        {languageButton}
        <button onClick={() => options(!menu)} aria-expanded={menu}>
          Действия
          <ChevronDown />
        </button>
        {menu && (
          <>
            <div className="dismiss" onClick={() => options(false)} />
            <div className="record-menu">
              <button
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
                Дублировать
              </button>
              <button
                onClick={() => {
                  if (i.status === "Архив" || confirm("Переместить в архив?")) {
                    put({
                      ...i,
                      status: i.status === "Архив" ? "Черновик" : "Архив",
                    });
                    back();
                  }
                }}
              >
                {i.status === "Архив" ? "Вернуть в черновики" : "В архив"}
              </button>
              <button
                className="danger"
                onClick={() => {
                  options(false);
                  del(item);
                }}
              >
                Удалить
              </button>
            </div>
          </>
        )}
      </div>
      <div className="manuscript">
        {en && <small>Английский перевод</small>}
        {k === 0 && i.previousId && lookup(i.previousId) && (
          <button className="link" onClick={() => open(lookup(i.previousId)!)}>
            <ArrowLeft />
            Предыдущая статья
          </button>
        )}
        {k !== 6 && (
          <div className="controls">
            {city()}
            {(k === 3 || k === 4) &&
              pick(
                "Локация",
                i.locationId,
                dict(1),
                (v) => (i.locationId = v),
                1,
              )}
            {k === 2 &&
              pick(
                "Радиостанция",
                i.stationId,
                dict(3),
                (v) => (i.stationId = v),
                3,
              )}
          </div>
        )}
        {k !== 4 && (
          <div className="headline">
            {text(
              i.title,
              [
                "Заголовок",
                "Название выпуска",
                "Название передачи",
                "Название события",
                "",
                "",
                "Название",
              ][k],
              false,
              k === 0 ? "Введите заголовок" : "Введите название",
            )}
          </div>
        )}
        {(k === 0 || k === 3) && (
          <div className="prose">
            {text(
              i.body,
              k === 0 ? "Текст статьи" : "Описание происходящего",
              true,
              "Начните писать…",
            )}
            <small>
              {i.body[lang].match(/\S+/g)?.length || 0} сл. ·{" "}
              {i.body[lang].length} зн.
            </small>
          </div>
        )}
        {k === 1 &&
          (i.pool ? (
            <p>
              Это пул из {i.articleIds.length} статей. Изменить его состав можно
              в расширенном режиме.
            </p>
          ) : (
            [0, 1, 2].map((j) => (
              <div key={j}>
                {pick(
                  "Статья " + (j + 1),
                  i.articleIds[j] || "",
                  articles,
                  (id) => {
                    while (i.articleIds.length < j) i.articleIds.push("");
                    i.articleIds[j] = id;
                  },
                )}
                {i.articleIds[j] &&
                  i.articleIds.indexOf(i.articleIds[j]) !== j && (
                    <small className="danger">
                      Эта статья уже есть в выпуске.
                    </small>
                  )}
              </div>
            ))
          ))}
        {k === 2 && (
          <div className="dialogue">
            <h3>Реплики участников</h3>
            {i.lines.map((l, j) => (
              <div className="speech" key={j}>
                {pick(
                  "Говорящий",
                  l.speakerId,
                  dict(2),
                  (id) => (l.speakerId = id),
                  2,
                  "Кто говорит?",
                )}
                {text(l.text, "Реплика " + (j + 1), true, "Текст реплики")}
                <div className="moves">
                  {j > 0 && <button onClick={() => swap(j, -1)}>Выше</button>}
                  {j < i.lines.length - 1 && (
                    <button onClick={() => swap(j, 1)}>Ниже</button>
                  )}
                  <button onClick={() => remove(i.lines, j, "реплику")}>
                    Убрать
                  </button>
                </div>
              </div>
            ))}
            <button
              className="link"
              onClick={() => {
                i.lines.push({ speakerId: "", notes: "", text: blank() });
                commit();
              }}
            >
              <Plus />
              Добавить реплику
            </button>
          </div>
        )}
        {k === 3 && (
          <>
            <h3>Действия игрока</h3>
            {i.choices.map((c, j) => (
              <div className="choice" key={j}>
                <div className="link-line">
                  <b>Вариант {j + 1}</b>
                  <button onClick={() => remove(i.choices, j, "вариант")}>
                    Убрать вариант
                  </button>
                </div>
                {text(c.label, "Текст кнопки")}
                {text(c.result, "Текст результата", true)}
                {c.success.length
                  ? c.success.map((v, index) => consequence(v, c, index))
                  : consequence(undefined, c, 0)}
                {!!c.success.length && (
                  <button
                    className="link"
                    onClick={() => {
                      c.success.push(newRule());
                      commit();
                    }}
                  >
                    <Plus />
                    Добавить последствие
                  </button>
                )}
              </div>
            ))}
            <button
              className="link"
              onClick={() => {
                i.choices.push(newChoice());
                commit();
              }}
            >
              <Plus />
              Добавить вариант
            </button>
          </>
        )}
        {k === 4 && (
          <>
            <div className="controls">
              {pick(
                "Персонаж",
                i.speakerId,
                dict(2),
                (id) => (i.speakerId = id),
                2,
              )}
              {i.triggerId
                ? pick(
                    "Ситуация",
                    i.triggerId,
                    dict(10),
                    (id) => (i.triggerId = id),
                    10,
                  )
                : pick(
                    "Ситуация",
                    i.categoryId,
                    dict(14),
                    (id) => (i.categoryId = id),
                    14,
                  )}
            </div>
            {text(i.body, "Текст реплики", true)}
            {alternatives.map((a, j) => {
              const copy = structuredClone(a);
              return (
                <div key={a.id}>
                  {text(copy.body, "Альтернатива " + (j + 1), true, "", () =>
                    batch(named(copy, a)),
                  )}
                  <button onClick={() => open(a)}>Открыть отдельно</button>
                </div>
              );
            })}
            <button
              className="link"
              onClick={() => {
                const { cityId, locationId, speakerId, triggerId, categoryId } =
                  i;
                batch({
                  ...make(4),
                  cityId,
                  locationId,
                  speakerId,
                  triggerId,
                  categoryId,
                });
              }}
            >
              <Plus />
              Добавить альтернативу
            </button>
          </>
        )}
        {(k === 0 || k === 2) && (
          <div className="feature">
            <Switch
              label="Влияет на валютный курс"
              checked={i.impact !== econ[0]}
              change={(enabled) => {
                if (!enabled) remember(i.impact);
                i.impact = enabled ? lastImpact : econ[0];
                if (enabled && !i.rates.length) i.rates.push(newRate());
                commit();
              }}
            />
            {i.impact !== econ[0] && (
              <>
                {i.rates.map((r, j) => (
                  <div key={j} className="controls">
                    {pick(
                      "Валютная пара",
                      r.currencyId,
                      dict(5, 6),
                      (id) => (r.currencyId = id),
                      6,
                    )}
                    <label>
                      Направление
                      <select
                        value={r.direction}
                        onChange={(e) => {
                          r.direction = e.target.value as typeof r.direction;
                          commit();
                        }}
                      >
                        <option>Рост</option>
                        <option>Снижение</option>
                      </select>
                    </label>
                    <label>
                      {r.range ? "От" : "Величина"}
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={r.amount}
                        onChange={(e) => {
                          r.amount =
                            e.target.value === "" ? "" : Number(e.target.value);
                          commit();
                        }}
                      />
                      {+r.amount < 0 && (
                        <small className="danger">
                          Укажите величину без минуса.
                        </small>
                      )}
                    </label>
                    {r.range && (
                      <label>
                        До
                        <input
                          type="number"
                          value={r.max}
                          onChange={(e) => {
                            r.max =
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value);
                            commit();
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
                {!i.rates.length && (
                  <button
                    onClick={() => {
                      i.rates.push(newRate());
                      commit();
                    }}
                  >
                    Добавить пару
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {k === 0 && (
          <div className="feature">
            <Switch
              label="Есть продолжение"
              checked={!!i.nextId || continuation}
              change={(on) => {
                if (on) setContinuation(true);
                else continuationTo();
              }}
            />
            {(continuation || i.nextId) && (
              <>
                <div className="controls">
                  <label>
                    Следующая статья
                    <select
                      aria-label="Следующая статья"
                      value={i.nextId}
                      onChange={(e) => continuationTo(lookup(e.target.value))}
                    >
                      <option value="">Выберите статью</option>
                      {articles
                        .filter(
                          (v) => v.status !== "Архив" || v.id === i.nextId,
                        )
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            {caption(v)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Интервал
                    <select
                      aria-label="Интервал"
                      value={
                        i.random
                          ? "random"
                          : custom || +i.delay > 3 || !i.delay
                            ? "other"
                            : i.delay
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustom(val === "other");
                        i.random = false;
                        i.delay = val === "other" ? 4 : +val;
                        commit();
                      }}
                    >
                      {i.random && (
                        <option value="random">Случайный интервал</option>
                      )}
                      <option value="1">В следующем выпуске</option>
                      <option value="2">Через один выпуск</option>
                      <option value="3">Через два выпуска</option>
                      <option value="other">Другой интервал</option>
                    </select>
                  </label>
                  {!i.random && (custom || +i.delay > 3 || !i.delay) && (
                    <label>
                      Номер выпуска после текущего
                      <input
                        type="number"
                        min="1"
                        value={i.delay}
                        onChange={(e) => {
                          i.delay = e.target.value ? +e.target.value : "";
                          commit();
                        }}
                      />
                      {(!Number.isInteger(i.delay) || +i.delay < 1) && (
                        <small className="danger">
                          Введите целое число от 1.
                        </small>
                      )}
                    </label>
                  )}
                </div>
                {notice && <p className="danger">{notice}</p>}
                {lookup(i.nextId) ? (
                  <button
                    className="link"
                    onClick={() => open(lookup(i.nextId)!)}
                  >
                    Открыть продолжение
                  </button>
                ) : (
                  <button
                    className="link"
                    onClick={() =>
                      continuationTo({ ...make(0), cityId: i.cityId })
                    }
                  >
                    <Plus />
                    Создать продолжение
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {k === 2 && related()}
        <div className="feature">
          <button
            className="extras"
            aria-expanded={extra}
            onClick={() => expand(!extra)}
          >
            <SlidersHorizontal />
            Дополнительно{extra ? <ChevronDown /> : <ChevronRight />}
          </button>
          {extra && (
            <>
              {k < 5 && k !== 2 && related()}
              <Editor {...props} embedded />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function Switch({
  label,
  checked,
  change,
}: {
  label: string;
  checked: boolean;
  change: (on: boolean) => void;
}) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => change(e.target.checked)}
      />
      {label}
    </label>
  );
}
