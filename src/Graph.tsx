import { ReactFlow, Background, Controls, MarkerType } from "@xyflow/react";
import { useState } from "react";
import { make, kinds, type Item } from "./model";
import { edges } from "./check";
import { colors, type Props } from "./Home";
export function Graph({
  p,
  put,
  open,
  add,
  del,
}: Props & {
  put: (i: Item) => void;
  del: (i: Item) => void;
  add: (k: number, i?: Item) => void;
}) {
  const [city, set] = useState(""),
    [type, filter] = useState(""),
    [q, query] = useState(""),
    [sort, order] = useState(false),
    [status, choose] = useState("");
  const items = p.items
    .filter(
      (i) =>
        i.kind < 5 &&
        (!city || i.cityId === city) &&
        (!type || i.kind === +type),
    )
    .sort(
      (a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id),
    );
  const index = new Map(items.map((i) => [i.id, i]));
  const lines = edges(p.items).filter((e) => index.has(e.a) && index.has(e.b));
  const nodes = items.map((i, j) => ({
    id: i.id,
    position: { x: i.x ?? (j % 3) * 300, y: i.y ?? Math.floor(j / 3) * 130 },
    data: { label: i.name || kinds[i.kind] },
    style: {
      borderColor: colors[i.kind],
      color: colors[i.kind],
      background: "var(--panel)",
      width: 190,
    },
  }));
  const connections = lines.map((e, j) => ({
    id: String(j),
    source: e.a,
    target: e.b,
    label: e.label,
    markerEnd: { type: MarkerType.ArrowClosed },
    style: {
      stroke: e.seq ? "#3cc8ac" : "#8592ad",
      strokeDasharray: e.seq ? "" : "6 5",
    },
  }));
  return (
    <>
      <div className="flex filters">
        <h2 className="grow">Сюжетные связи</h2>
        <select onChange={(e) => set(e.target.value)}>
          <option value="">Все города</option>
          {p.items
            .filter((i) => i.kind === 6 && i.book === "Города")
            .map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
        </select>
        <select onChange={(e) => filter(e.target.value)}>
          <option value="">Все категории</option>
          {kinds.slice(0, 5).map((v, j) => (
            <option key={v} value={j}>
              {v}
            </option>
          ))}
        </select>
        <button className="primary" onClick={() => add(5)}>
          + Связь
        </button>
      </div>
      <p>
        Соедините точки узлов. Двойной щелчок открывает материал, нажатие на
        линию — её источник или параметры. Пунктиром показаны необязательные
        переходы.
      </p>
      <div className="graph">
        <ReactFlow
          key={city + type + items.length}
          defaultNodes={nodes}
          edges={connections}
          fitView
          deleteKeyCode={null}
          onNodeDragStop={(_, node) =>
            put({ ...index.get(node.id)!, ...node.position })
          }
          onNodeDoubleClick={(_, node) => open(index.get(node.id)!)}
          onConnect={({ source: a, target: b }) => {
            if (a && b)
              add(5, {
                ...make(5, index.get(a)?.name + " → " + index.get(b)?.name),
                fromId: a,
                toId: b,
              });
          }}
          onEdgeClick={(_, edge) => {
            const e = lines[+edge.id];
            open(e.link || index.get(e.a)!);
          }}
        >
          <Controls />
          <Background />
        </ReactFlow>
      </div>
      <div className="flex filters">
        <input
          placeholder="Поиск связей"
          onChange={(e) => query(e.target.value)}
        />
        <select onChange={(e) => choose(e.target.value)}>
          <option value="">Все типы</option>
          {[
            ...new Set(
              p.items.filter((i) => i.kind === 5).map((i) => i.relation),
            ),
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button onClick={() => order(!sort)}>{sort ? "Я → А" : "А → Я"}</button>
      </div>
      {p.items
        .filter(
          (i) =>
            i.kind === 5 &&
            (!status || i.relation === status) &&
            ((!type && !city) || index.has(i.fromId) || index.has(i.toId)) &&
            i.name.toLowerCase().includes(q.toLowerCase()),
        )
        .sort((a, b) => a.name.localeCompare(b.name) * (sort ? -1 : 1))
        .map((i) => (
          <div className="flex" key={i.id}>
            <button onClick={() => open(i)}>
              {i.name || "Без названия"} · {i.relation}
            </button>
            <button onClick={() => del(i)}>Удалить</button>
          </div>
        ))}
    </>
  );
}
