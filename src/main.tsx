import React, { useCallback, useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Search,
  Settings,
  Languages,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  Folder,
  CloudCheck,
  Download,
  Upload,
  Undo2,
  Redo2,
  CheckCheck,
  Plus,
  HardDrive,
  Save,
  Files,
  Trash2,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@xyflow/react/dist/style.css";
import "./style.css";
import "./writer.css";
import { Writer, simpleBooks, recent } from "./Writer";
import { City } from "./City";
import { FolderOpen, SlidersHorizontal, Ellipsis } from "lucide-react";
import {
  create,
  make,
  merge,
  parse,
  uuid,
  now,
  kinds,
  single,
  refs,
  type Item,
  type Project,
} from "./model";
import { demo } from "./demo";
import {
  backup,
  projects,
  remove,
  save,
  snapshots,
  type Snapshot,
} from "./storage";
import { Home, Icon, icons, Badge, fmt } from "./Home";
import { byDate, check } from "./check";
import { download, archive, game } from "./export";
import { Editor, Library, Translation } from "./Editor";
import { Graph } from "./Graph";
const root = createRoot(document.getElementById("root")!);
async function start() {
  const all = await projects();
  if (!all.length) {
    all.push(demo());
    await save(all[0]);
  }
  root.render(
    <App
      all={all}
      initial={
        all.find((p) => p.id === localStorage.getItem("studio.active")) ||
        all[0]
      }
    />,
  );
}
start().catch((e) =>
  root.render(
    <p>
      Не удалось открыть IndexedDB. Проверьте доступ к хранилищу. {String(e)}
    </p>,
  ),
);
function App({ all, initial }: { all: Project[]; initial: Project }) {
  const [p, set] = useState(initial),
    [catalog, setCatalog] = useState(all),
    [simple, mode] = useState(true),
    [k, page] = useState(0),
    [id, select] = useState(() => recent(initial, 0)),
    [dialog, modal] = useState(""),
    [drawer, toggle] = useState(false),
    [q, query] = useState(""),
    [toast, msg] = useState(""),
    [state, status] = useState("Сохранено"),
    [snaps, setSnaps] = useState<Snapshot[]>([]),
    [incoming, receive] = useState<Project>(),
    [ids, choose] = useState<string[]>([]),
    [replace, overwrite] = useState(false),
    [categories, filter] = useState([0, 1, 2, 3, 4, 5]),
    [city, region] = useState(""),
    [ready, only] = useState(false);
  const undo = useRef<Project[]>([]),
    redo = useRef<Project[]>([]),
    latest = useRef(p),
    saved = useRef(p),
    timer = useRef(0),
    lastEdit = useRef(0);
  const item = p.items.find((i) => i.id === id);
  const go = useCallback((j: number) => {
    page(j);
    select("");
    modal("");
    toggle(false);
    query("");
    window.scrollTo(0, 0);
  }, []);
  function navigate(j: number) {
    go(j);
    if (simple && j < 5) select(recent(p, j));
  }
  function changeMode() {
    window.scrollTo(0, 0);
    mode(!simple);
    toggle(false);
    if (!simple && (k < 0 || k === 5 || k > 6)) go(0);
    if (!simple && k === 6 && item && !simpleBooks.includes(item.book)) go(6);
  }
  const open = useCallback(
    (i: Item) => {
      if (i.kind === 5 || (i.kind === 6 && !simpleBooks.includes(i.book)))
        mode(false);
      lastEdit.current = 0;
      go(i.kind);
      select(i.id);
    },
    [go],
  );
  function notify(s: string) {
    msg(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => msg(""), 3500);
  }
  async function persist(v: Project) {
    try {
      await save(v);
      if (latest.current === v) {
        saved.current = v;
        status("Сохранено");
      }
    } catch (e) {
      status("Ошибка записи");
      notify(String(e));
    }
  }
  function update(v: Project, record = true) {
    if (record) {
      if (
        !undo.current.length ||
        Date.now() - lastEdit.current > 600 ||
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName || "")
      ) {
        undo.current = [...undo.current.slice(-49), p];
      }
      lastEdit.current = Date.now();
      redo.current = [];
    }
    latest.current = { ...v, modified: now() };
    set(latest.current);
    status("Сохранение…");
  }
  function history(back: boolean) {
    const a = back ? undo : redo,
      b = back ? redo : undo;
    const v = a.current.pop();
    if (v) {
      b.current.push(p);
      lastEdit.current = 0;
      update(v, false);
    }
  }
  function batch(...records: Item[]) {
    const changed = new Map(
      records.map((i) => [i.id, { ...i, modified: now() }]),
    );
    const items = p.items.map((old) => {
      const next = changed.get(old.id);
      changed.delete(old.id);
      return next || old;
    });
    update({ ...p, items: [...items, ...changed.values()] });
  }
  function put(i: Item) {
    update({
      ...p,
      items: [
        ...p.items.filter((v) => v.id !== i.id),
        { ...i, modified: now() },
      ],
    });
  }
  function add(j: number, base?: Item) {
    const i = base || make(j);
    lastEdit.current = 0;
    put(i);
    open(i);
  }
  function del(i: Item) {
    const used = p.items.filter(
      (v) => v !== i && refs(v).some((r) => r.id === i.id),
    );
    if (used.length)
      return alert(
        "Сначала уберите ссылки из материалов • " +
          used.map((x) => x.name || x.id).join(", "),
      );
    if (confirm("Удалить «" + i.name + "»?")) {
      update({ ...p, items: p.items.filter((v) => v !== i) });
      if (i.id === id || k === 5) go(i.kind);
      notify("Удалено");
    }
  }
  async function switchTo(v: Project, deleting = false) {
    if (
      saved.current !== p &&
      !confirm("Есть несохранённые изменения. Записать их перед переходом?")
    )
      return;
    try {
      if (saved.current !== p) await save(p);
      if (v.id === p.id) await backup(p);
      await save(v);
      if (deleting) await remove(p.id);
      setCatalog(await projects());
      region("");
      latest.current = saved.current = v;
      set(v);
      undo.current = [];
      redo.current = [];
      status("Сохранено");
      go(simple ? 0 : -1);
      if (simple) select(recent(v, 0));
      notify("Проект открыт");
    } catch (e) {
      alert(String(e));
    }
  }
  useEffect(() => {
    if (saved.current === p) return;
    const t = setTimeout(() => persist(p), 280);
    return () => clearTimeout(t);
  }, [p]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (latest.current !== saved.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const flush = () => {
      if (document.hidden && latest.current !== saved.current)
        void persist(latest.current);
    };
    window.addEventListener("beforeunload", leave);
    document.addEventListener("visibilitychange", flush);
    const t = setInterval(
      () => backup(latest.current, false).catch((e) => notify(String(e))),
      60000,
    );
    return () => {
      clearInterval(t);
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("visibilitychange", flush);
    };
  }, []);
  useEffect(() => {
    if (k === 8) snapshots(p.id).then(setSnaps);
  }, [k, p.id]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        modal("");
        toggle(false);
      }
      if (e.metaKey || e.ctrlKey) {
        if (e.code === "KeyK") {
          e.preventDefault();
          modal("Поиск по проекту");
        }
        if (e.code === "KeyS") {
          e.preventDefault();
          void persist(p);
        }
        if (
          ["KeyZ", "KeyY"].includes(e.code) &&
          !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName || "")
        ) {
          e.preventDefault();
          history(e.code === "KeyZ" && !e.shiftKey);
        }
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  async function read(file: File) {
    try {
      const v = parse(
        new TextDecoder("utf-8", { fatal: true }).decode(
          await file.arrayBuffer(),
        ),
      );
      receive(v);
      choose([]);
      overwrite(false);
      modal(dialog === "Объединить проекты" ? "Объединение" : "Импорт проекта");
    } catch (e) {
      alert("Не удалось прочитать файл. " + String(e));
    }
  }
  const props = { p, go, open, modal, add, put, del };
  const nav = [
    House,
    icons[1],
    icons[2],
    icons[3],
    icons[4],
    icons[5],
    icons[6],
    Languages,
    Settings,
  ];
  const pages = [-1, 0, 2, 3, 4, 5, 6, 7, 8];
  const title = [
    "Главная",
    "Газетные выпуски",
    ...kinds.slice(2),
    "Локализация",
    "Настройки проекта",
  ];
  const list = !["Поиск по проекту", "Все материалы"].includes(dialog)
    ? []
    : p.items
        .filter(
          (i) =>
            !q || JSON.stringify(i).toLowerCase().includes(q.toLowerCase()),
        )
        .sort(byDate);
  const issues = dialog === "Проверка проекта" ? check(p) : [];
  const output =
    dialog === "Экспорт для игры" ? game(p, categories, city, ready) : null;
  const exists = catalog.some((v) => v.id === incoming?.id);
  const copy = (v: Project) => ({
    ...v,
    id: uuid(),
    created: now(),
    modified: now(),
    name: v.name + " • копия",
  });
  const newProject = () => {
    const name = prompt("Название проекта");
    if (name?.trim()) void switchTo(create(name));
  };
  const projectFile = () => {
    download(p.name + ".scp", p);
    notify("Файл .scp подготовлен");
  };
  return (
    <div
      className={
        "app " +
        (simple ? "simple " : "") +
        (p.settings.dark ? "dark" : "light")
      }
    >
      {drawer && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={drawer ? "show" : ""}>
        <div className="brand">
          <img src="./mark.svg" />{" "}
          <div>
            Speculator<small>CONTENT STUDIO</small>
          </div>
        </div>
        <nav>
          {nav.map((I, j) =>
            simple && ![1, 2, 3, 4, 6].includes(j) ? null : (
              <React.Fragment key={j}>
                {!simple && [1, 6].includes(j) && (
                  <h5>{j === 1 ? "Контент" : "Инструменты"}</h5>
                )}
                <button
                  className={
                    k === pages[j] || (k === 1 && j === 1) ? "active" : ""
                  }
                  onClick={() => navigate(pages[j])}
                >
                  <I />
                  {simple
                    ? [
                        "",
                        "Газеты",
                        "Радио",
                        "События",
                        "Реплики NPC",
                        "",
                        "Справочники",
                      ][j]
                    : title[j]}
                </button>
              </React.Fragment>
            ),
          )}
        </nav>
        {simple ? (
          <div className="skyline">
            <City />
          </div>
        ) : (
          <footer>
            <button onClick={() => modal("Проверка проекта")}>
              <CheckCheck />
              Проверка проекта
            </button>
            <button
              onClick={() =>
                update({ ...p, settings: { dark: !p.settings.dark } })
              }
            >
              {p.settings.dark ? <Sun /> : <Moon />}
              {p.settings.dark ? "Светлая" : "Тёмная"} тема
            </button>
          </footer>
        )}
      </aside>
      <main>
        <div className="top">
          <button
            className="mobile"
            aria-label="Меню"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <button className="project" onClick={() => modal("Проекты")}>
            <Folder />
            <span>{p.name}</span>
            <ChevronDown size={15} />
          </button>
          {simple ? (
            <>
              <button className="w-open" onClick={() => modal("Проекты")}>
                <FolderOpen />
                Открыть проект
              </button>
              <button
                className="w-save"
                title="Скачать переносимую копию всего проекта .scp"
                onClick={projectFile}
              >
                <Download />
                Сохранить в файл
              </button>
              <button
                className="w-search"
                onClick={() => {
                  query("");
                  modal("Поиск по проекту");
                }}
              >
                <Search />
                Поиск
              </button>
              <span
                className={
                  "w-saved " + (state === "Сохранено" ? "" : "pending")
                }
                role="status"
                aria-label={state}
                title="Автосохранение в этом браузере"
              >
                <CloudCheck />
                <span>
                  {state === "Сохранено" ? "Сохранено в браузере" : state}
                </span>
              </span>
            </>
          ) : (
            <>
              <button
                className="search"
                aria-label="Поиск по проекту"
                onClick={() => {
                  query("");
                  modal("Поиск по проекту");
                }}
              >
                <Search />
                <span>Поиск по проекту</span>
                <kbd>Ctrl K</kbd>
              </button>
              <div className="tools">
                {k !== -1 && (
                  <>
                    <button
                      title="Отменить"
                      disabled={!undo.current.length}
                      onClick={() => history(true)}
                    >
                      <Undo2 />
                    </button>
                    <button
                      title="Повторить"
                      disabled={!redo.current.length}
                      onClick={() => history(false)}
                    >
                      <Redo2 />
                    </button>
                  </>
                )}
                <button
                  className="saved"
                  title="Сохранить • Ctrl S"
                  onClick={() => persist(p)}
                >
                  <CloudCheck />
                  <span>{state}</span>
                </button>
                <button
                  className="outline"
                  aria-label="Экспорт"
                  onClick={() => modal("Экспорт")}
                >
                  <Download />
                  <span>Экспорт</span>
                  <ChevronDown size={14} />
                </button>
              </div>
            </>
          )}
          <button
            className="mode"
            aria-label={simple ? "Расширенный режим" : "Простой режим"}
            title={
              simple ? "Открыть расширенный режим" : "Вернуться в простой режим"
            }
            onClick={changeMode}
          >
            <SlidersHorizontal />
            {simple ? (
              <>
                <span>Расширенный режим</span>
                <strong>Режим</strong>
              </>
            ) : (
              "Простой режим"
            )}
          </button>
          {simple && (
            <button className="w-more" onClick={() => modal("Ещё")}>
              <Ellipsis />
              Ещё
            </button>
          )}
        </div>
        {state !== "Сохранено" && (!simple || state === "Ошибка записи") && (
          <small className="mobile">{state}</small>
        )}
        <article key={k + "-" + p.id}>
          {simple && k !== 8 ? (
            <Writer
              {...props}
              batch={batch}
              item={item}
              k={k}
              navigate={navigate}
            />
          ) : k === -1 ? (
            <Home {...props} />
          ) : k === 8 ? (
            <div className="panel form">
              <h2>Настройки проекта</h2>
              <label>
                Название
                <input
                  value={p.name}
                  onChange={(e) => {
                    if (e.target.value.trim())
                      update({ ...p, name: e.target.value });
                  }}
                />
              </label>
              {!simple && <small>{p.id}</small>}
              <div className="flex">
                <button onClick={() => modal("Проекты")}>
                  <Folder />
                  Проекты
                </button>
                <button onClick={() => switchTo(copy(p))}>
                  <Files />
                  Сохранить копию
                </button>
                <button onClick={projectFile}>
                  <Download />
                  Скачать .scp
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    if (
                      confirm(
                        "Удалить локальный проект «" +
                          p.name +
                          "» и все его резервные снимки?",
                      )
                    )
                      void switchTo(
                        catalog.find((v) => v.id !== p.id) ||
                          create("Новый проект"),
                        true,
                      );
                  }}
                >
                  <Trash2 />
                  Удалить проект
                </button>
              </div>
              <h3>Резервные снимки</h3>
              <p>
                Хранятся в этом браузере. Для переноса и защиты от очистки
                данных скачайте .scp.
              </p>
              <button
                onClick={async () => {
                  try {
                    await backup(p);
                    setSnaps(await snapshots(p.id));
                    notify("Снимок создан");
                  } catch (e) {
                    alert(String(e));
                  }
                }}
              >
                <Save />
                Создать снимок
              </button>
              {snaps.map((s) => (
                <div key={s.at} className="flex">
                  {fmt(new Date(s.at).toISOString())} ·{" "}
                  {s.manual ? "Вручную" : "Авто"}
                  <button
                    onClick={() => {
                      if (confirm("Восстановить эту версию?"))
                        void switchTo(parse(JSON.stringify(s.p)));
                    }}
                  >
                    Восстановить
                  </button>
                  <button onClick={() => download(s.p.name + ".scp", s.p)}>
                    <Download />
                  </button>
                </div>
              ))}
            </div>
          ) : k === 7 ? (
            <Translation {...props} />
          ) : item ? (
            <Editor key={id} {...props} item={item} />
          ) : k === 5 ? (
            <Graph {...props} />
          ) : (
            <Library {...props} k={k} />
          )}
        </article>
      </main>
      {dialog && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) modal("");
          }}
        >
          <section className="panel dialog">
            <header>
              {dialog}
              <button onClick={() => modal("")}>
                <X />
              </button>
            </header>
            {dialog === "Ещё" && (
              <>
                <button onClick={newProject}>Новый проект</button>
                <button onClick={() => modal("Объединить проекты")}>
                  Объединить проекты
                </button>
                <button onClick={() => go(8)}>
                  Настройки и резервные снимки
                </button>
                <button onClick={() => modal("Проверка проекта")}>
                  Проверка проекта
                </button>
                <button onClick={() => modal("Экспорт для игры")}>
                  Экспорт для игры · JSON / ZIP
                </button>
                <button
                  onClick={() => {
                    update({ ...p, settings: { dark: !p.settings.dark } });
                    modal("");
                  }}
                >
                  {p.settings.dark ? "Светлая" : "Тёмная"} тема
                </button>
                <p>
                  Автосохранение работает в этом браузере. Чтобы перенести
                  проект на другое устройство, выберите «Сохранить в файл».
                </p>
              </>
            )}
            {["Проекты", "Объединить проекты"].includes(dialog) && (
              <>
                {dialog === "Проекты" && (
                  <button className="primary" onClick={newProject}>
                    <Plus />
                    Новый проект
                  </button>
                )}
                <label className="button">
                  <Upload />
                  {simple ? "Выбрать файл .scp" : "Открыть или объединить .scp"}
                  <input
                    hidden
                    type="file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void read(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                {dialog === "Проекты" && (
                  <>
                    {catalog.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => (v.id === p.id ? go(8) : switchTo(v))}
                      >
                        <HardDrive />
                        {v.id === p.id ? p.name + " · Настройки" : v.name}
                      </button>
                    ))}
                    <button onClick={() => switchTo(demo())}>
                      Создать демопроект
                    </button>
                  </>
                )}
              </>
            )}
            {dialog === "Создать материал" &&
              single.slice(0, 6).map((s, j) => (
                <button key={s} onClick={() => add(j)}>
                  <Icon k={j} />
                  {s}
                </button>
              ))}
            {dialog === "Экспорт" && (
              <>
                <button onClick={projectFile}>
                  <Download />
                  Полный проект .scp
                </button>
                <button onClick={() => modal("Экспорт для игры")}>
                  Экспорт для игры · JSON / ZIP
                </button>
              </>
            )}
            {output && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={ready}
                    onChange={() => only(!ready)}
                  />{" "}
                  Только готовые материалы
                </label>
                <select value={city} onChange={(e) => region(e.target.value)}>
                  <option value="">Все города</option>
                  {p.items
                    .filter((i) => i.kind === 6 && i.book === "Города")
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} и общие
                      </option>
                    ))}
                </select>
                {kinds.map((s, j) => (
                  <label key={j}>
                    <input
                      type="checkbox"
                      disabled={j === 6}
                      checked={j === 6 || categories.includes(j)}
                      onChange={() =>
                        filter(
                          categories.includes(j)
                            ? categories.filter((x) => x !== j)
                            : [...categories, j],
                        )
                      }
                    />{" "}
                    {s} · {Object.values(output.data.manifest.counts)[j]}
                  </label>
                ))}
                <p>
                  Ошибок {output.errors.filter((e) => !e.warn).length} ·
                  Предупреждений {output.errors.filter((e) => e.warn).length}
                </p>
                <div className="flex">
                  {["json", "zip"].map((ext, j) => (
                    <button
                      className="primary"
                      key={ext}
                      disabled={output.errors.some((e) => !e.warn)}
                      onClick={() => {
                        download(
                          "speculator." + ext,
                          j ? archive(output.data) : output.data,
                        );
                        notify(
                          "Подготовлен " +
                            ext +
                            " • " +
                            Object.values(output.data.manifest.counts).reduce(
                              (a, b) => a + b,
                              0,
                            ) +
                            " записей",
                        );
                      }}
                    >
                      {ext.toUpperCase()}
                    </button>
                  ))}
                </div>
              </>
            )}
            {(output?.errors || issues)
              .sort((a, b) => +a.warn - +b.warn)
              .map(({ i, msg, warn }, j) => (
                <button key={j} onClick={() => open(i)}>
                  {warn ? "⚠" : "⛔"} {i.name || single[i.kind]} · {msg}
                </button>
              ))}
            {dialog === "Проверка проекта" && !issues.length && "Ошибок нет"}
            {["Поиск по проекту", "Все материалы"].includes(dialog) && (
              <>
                <input
                  autoFocus
                  placeholder="Найти…"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                {list.map((i) => (
                  <button key={i.id} onClick={() => open(i)}>
                    <Icon k={i.kind} />
                    <span className="grow">{i.name || single[i.kind]}</span>
                    <Badge i={i} />
                  </button>
                ))}
              </>
            )}
            {["Импорт проекта", "Объединение"].includes(dialog) && incoming && (
              <>
                <h3>
                  {incoming.name} · {incoming.items.length} записей
                </h3>
                {dialog === "Импорт проекта" && (
                  <>
                    {!simple && (
                      <p>
                        Ошибок при проверке{" "}
                        {check(incoming).filter((x) => !x.warn).length}
                      </p>
                    )}
                    <button
                      className="primary"
                      onClick={() =>
                        switchTo(exists ? copy(incoming) : incoming)
                      }
                    >
                      {exists ? "Открыть как копию" : "Открыть проект"}
                    </button>
                    {exists && (
                      <button
                        onClick={async () => {
                          if (
                            confirm(
                              "Заменить существующий проект его версией из файла?",
                            )
                          ) {
                            const old = catalog.find(
                              (x) => x.id === incoming.id,
                            )!;
                            if (old.id !== p.id) await backup(old);
                            void switchTo(incoming);
                          }
                        }}
                      >
                        Заменить локальную версию
                      </button>
                    )}
                    {simple && (
                      <button onClick={() => modal("Объединение")}>
                        Выбрать материалы для объединения
                      </button>
                    )}
                  </>
                )}
                {(!simple || dialog === "Объединение") && (
                  <>
                    <h3>Добавить в текущий проект</h3>
                    <p>
                      Зависимости добавляются автоматически. Совпадающих UUID в
                      файле{" "}
                      {
                        incoming.items.filter((i) =>
                          p.items.some((v) => v.id === i.id),
                        ).length
                      }
                    </p>
                    <select
                      value={+replace}
                      onChange={(e) => overwrite(!!+e.target.value)}
                    >
                      <option value="0">Сохранить местные версии</option>
                      <option value="1">
                        Заменить совпадения, включая зависимости
                      </option>
                    </select>
                    <button
                      disabled={!ids.length}
                      onClick={async () => {
                        try {
                          const result = merge(p, incoming, ids, replace);
                          if (
                            confirm(
                              "Объединить? Ошибок после слияния • " +
                                check(result).filter((e) => !e.warn).length,
                            )
                          ) {
                            await backup(p);
                            update(result);
                            go(simple ? 0 : -1);
                            notify("Объединено");
                          }
                        } catch (e) {
                          alert(String(e));
                        }
                      }}
                    >
                      Объединить ({ids.length})
                    </button>
                    <label>
                      <input
                        type="checkbox"
                        checked={ids.length === incoming.items.length}
                        onChange={(e) =>
                          choose(
                            e.target.checked
                              ? incoming.items.map((i) => i.id)
                              : [],
                          )
                        }
                      />{" "}
                      Все
                    </label>
                    {incoming.items.map((i) => (
                      <label key={i.id}>
                        <input
                          type="checkbox"
                          checked={ids.includes(i.id)}
                          onChange={() =>
                            choose(
                              ids.includes(i.id)
                                ? ids.filter((x) => x !== i.id)
                                : [...ids, i.id],
                            )
                          }
                        />{" "}
                        {kinds[i.kind]} · {i.name}{" "}
                        {p.items.some((v) => v.id === i.id) && "• совпадение"}
                      </label>
                    ))}
                  </>
                )}
              </>
            )}
          </section>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
