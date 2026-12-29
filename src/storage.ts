import { openDB } from "idb";
import { parse, type Project } from "./model";
const db = openDB("speculator-studio", 1, {
  upgrade(d) {
    d.createObjectStore("projects");
    d.createObjectStore("backups");
  },
});
// Never silently overwrite a revision changed in a different tab.
const revisions = new Map<string, string>();
export async function projects(): Promise<Project[]> {
  const all = (await (await db).getAll("projects")).map((v) =>
    parse(JSON.stringify(v)),
  );
  for (const p of all)
    if (!revisions.has(p.id)) revisions.set(p.id, p.modified);
  return all;
}
async function write(id: string, p?: Project) {
  const tx = (await db).transaction("projects", "readwrite");
  const current = await tx.store.get(id);
  if (current?.modified !== revisions.get(id))
    throw Error(
      "Проект изменён в другой вкладке. Скачайте .scp перед перезагрузкой.",
    );
  if (p) await tx.store.put(p, id);
  else await tx.store.delete(id);
  await tx.done;
  if (p) revisions.set(id, p.modified);
  else revisions.delete(id);
}
export async function remove(id: string) {
  await write(id);
  await (await db).delete("backups", id);
}
export async function save(p: Project) {
  await write(p.id, p);
  localStorage.setItem("studio.active", p.id);
}
export type Snapshot = { at: number; p: Project; manual: boolean };
export async function snapshots(id: string): Promise<Snapshot[]> {
  return (await (await db).get("backups", id)) || [];
}
export async function backup(p: Project, manual = true) {
  const list = await snapshots(p.id);
  if (
    !manual &&
    list.length &&
    (Date.now() - list[0].at < 300000 || p.modified === list[0].p.modified)
  )
    return;
  const next = [{ p, at: Date.now(), manual }, ...list];
  let auto = 0;
  await (
    await db
  ).put(
    "backups",
    next.filter((v) => v.manual || ++auto <= 10),
    p.id,
  );
}
