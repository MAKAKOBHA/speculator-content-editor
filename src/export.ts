import { zipSync, strToU8 } from "fflate";
import { texts, type Project } from "./model";
import { check } from "./check";
export const keys = [
  "newspapers",
  "newspaper_issues",
  "radio_broadcasts",
  "events",
  "npc_dialogues",
  "story_links",
  "dictionaries",
];
export function game(
  p: Project,
  selected: number[],
  city: string,
  ready: boolean,
) {
  const items = p.items.filter(
    (i) =>
      i.kind === 6 ||
      (selected.includes(i.kind) &&
        (!city || !i.cityId || city === i.cityId) &&
        (!ready || i.status === "Готово")),
  );
  const errors = check({ ...p, items });
  const content = Object.fromEntries(
    keys.map((k, j) => [
      k,
      items
        .filter((i) => i.kind === j)
        .map(({ notes, x, y, ...item }) => ({
          ...item,
          lines: item.lines.map(({ notes, ...l }) => l),
        })),
    ]),
  );
  function locale(lang: "ru" | "en") {
    return Object.fromEntries(
      items.flatMap((i) => texts(i).map(([k, v]) => [i.id + "." + k, v[lang]])),
    );
  }
  return {
    errors,
    data: {
      manifest: {
        version: 1,
        project: p.id,
        modified: p.modified,
        counts: Object.fromEntries(keys.map((k) => [k, content[k].length])),
      },
      ...content,
      localization_ru: locale("ru"),
      localization_en: locale("en"),
    },
  };
}
export function archive(data: object) {
  return zipSync(
    Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k + ".json",
        strToU8(JSON.stringify(v, null, 2)),
      ]),
    ),
  );
}
export function download(name: string, data: object) {
  const blob =
    data instanceof Uint8Array
      ? new Blob([new Uint8Array(data)], { type: "application/zip" })
      : new Blob([JSON.stringify(data, null, 2)], {
          type: "application/json;charset=utf-8",
        });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
