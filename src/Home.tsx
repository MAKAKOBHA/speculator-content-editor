import {
  Newspaper,
  Radio,
  Zap,
  MessagesSquare,
  Network,
  FileText,
  BookOpen,
  Clock3,
  ArrowRight,
  Plus,
  ChevronRight,
  Languages,
  CircleCheck,
  TriangleAlert,
  CalendarDays,
} from "lucide-react";
import { kinds, statuses, texts, type Item, type Project } from "./model";
import { byDate, check, edges } from "./check";
import { City } from "./City";
export const icons = [
  FileText,
  Newspaper,
  Radio,
  Zap,
  MessagesSquare,
  Network,
  BookOpen,
];
export const colors = [
  "#64b4ff",
  "#a493ff",
  "#f4ac58",
  "#ef829e",
  "#51d8b8",
  "#9bb9fc",
  "#77cbe2",
];
export function Icon({ k }: { k: number }) {
  const I = icons[k];
  return (
    <span className="tile" style={{ color: colors[k] }}>
      <I />
    </span>
  );
}
export function Badge({ i }: { i: Item }) {
  return (
    <span className={"badge s" + statuses.indexOf(i.status)}>
      ●　{i.status}
    </span>
  );
}
export const fmt = (s: string) =>
  new Date(s).toLocaleString("ru", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export type Props = {
  p: Project;
  open: (i: Item) => void;
  go: (k: number) => void;
  modal: (s: string) => void;
};
export function Home({ p, open, go, modal }: Props) {
  const list = p.items.filter((i) => i.kind < 5).sort(byDate),
    n = list.length;
  const count = statuses.map((s) => list.filter((i) => i.status === s).length);
  const palette = ["#8693a8", "#64aaff", "#efb460", "#4ed7b1", "#c4a0ed"];
  let pos = 0;
  const gradient = count
    .map(
      (x, j) =>
        palette[j] + " " + pos + "% " + (pos += (x * 100) / (n || 1)) + "%",
    )
    .join(",");
  const strings = list.flatMap(texts);
  const progress = Math.round(
    (100 * strings.filter(([, v]) => v.en.trim()).length) /
      (strings.length || 1),
  );
  const issues = check(p);
  const seq = edges(p.items).filter((e) => e.seq);
  const chains = new Set(
    seq.map((i) => i.a).filter((id) => !seq.some((i) => i.b === id)),
  ).size;
  return (
    <div className="dashboard">
      <section className="hero">
        <City />
        <div>
          <h1>Обзор проекта</h1>
          <p>
            <CalendarDays size={15} /> Последнее сохранение · {fmt(p.modified)}
          </p>
          <button className="primary" onClick={() => modal("Создать материал")}>
            <Plus />
            Создать материал
          </button>
        </div>
      </section>
      <div className="stats">
        {kinds.slice(0, 5).map((label, k) => (
          <button key={k} onClick={() => go(k)}>
            <Icon k={k} />
            <strong>{list.filter((i) => i.kind === k).length}</strong>
            <span>
              {[
                "Статьи",
                "Выпуски газет",
                "Радиоэфиры",
                "События",
                "Реплики NPC",
              ][k] || label}
            </span>
          </button>
        ))}
      </div>
      <div className="columns">
        <section className="panel recent">
          <header>
            <Clock3 />
            Недавние изменения
            <button className="link" onClick={() => modal("Все материалы")}>
              Все <ArrowRight />
            </button>
          </header>
          {list.slice(0, 6).map((i) => (
            <button className="row" key={i.id} onClick={() => open(i)}>
              <Icon k={i.kind} />
              <span className="grow">
                {i.name || "Без названия"}
                <small>
                  {kinds[i.kind]} ·{" "}
                  {p.items.find((v) => v.id === i.cityId)?.name || "Все города"}
                </small>
              </span>
              <Badge i={i} />
              <time>{fmt(i.modified)}</time>
              <ChevronRight size={15} />
            </button>
          ))}
          {!n && <p>Создайте первый материал, чтобы начать работу.</p>}
        </section>
        <div className="stack">
          <section className="panel">
            <header>Готовность контента</header>
            <div className="progress">
              <div
                className="donut"
                style={{
                  background: n
                    ? "conic-gradient(" + gradient + ")"
                    : "var(--line)",
                }}
              >
                <div>
                  <strong>{n}</strong>
                  <small>Всего</small>
                </div>
              </div>
              <div className="grow">
                {statuses.map(
                  (s, j) =>
                    (j !== 4 || count[4] > 0) && (
                      <div key={s} className="legend">
                        <i style={{ background: palette[j] }} />
                        {s}
                        <b>{count[j]}</b>
                      </div>
                    ),
                )}
              </div>
            </div>
          </section>
          <section className="panel info">
            <button onClick={() => go(7)}>
              <Languages />
              Локализация <b>{progress}%</b>
            </button>
            <progress max="100" value={progress} />
            <button onClick={() => go(5)}>
              <Network />
              Сюжетные цепочки <b>{chains}</b>
            </button>
            <button onClick={() => modal("Проверка проекта")}>
              {issues.some((x) => !x.warn) ? (
                <TriangleAlert />
              ) : (
                <CircleCheck />
              )}
              Ошибки проекта <b>{issues.filter((x) => !x.warn).length}</b>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
