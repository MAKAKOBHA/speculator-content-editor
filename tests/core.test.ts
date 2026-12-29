import { test } from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { parse, create, make, merge, blank, newRule } from "../src/model";
import { demo } from "../src/demo";
import { game, archive } from "../src/export";
import { check } from "../src/check";
test("UTF-8 .scp round trip with multiple speakers and choices", () => {
  const p = demo(),
    r = p.items.find((i) => i.kind === 2)!,
    e = p.items.find((i) => i.kind === 3)!;
  const actor = make(6, "Б", "Персонажи");
  p.items.push(actor);
  r.lines.push({
    speakerId: actor.id,
    text: blank("Ёж 🦔\n東京"),
    notes: "тест",
  });
  e.choices[0].success.push({
    ...newRule(),
    typeId: p.items.find((i) => i.book === "Типы последствий")!.id,
  });
  assert.deepEqual(parse(Buffer.from(JSON.stringify(p)).toString("utf8")), p);
  assert.deepEqual(
    check(p).filter((v) => !v.warn),
    [],
  );
});
test("invalid input, nested corruption, duplicate UUID, version", () => {
  const p = demo();
  for (const x of [
    "{",
    "null",
    JSON.stringify({ ...p, schemaVersion: 9 }),
    JSON.stringify({ ...p, items: [...p.items, p.items[0]] }),
    JSON.stringify({ ...p, items: [{ ...p.items[0], choices: [{}] }] }),
  ])
    assert.throws(() => parse(x));
});
test("v0 migration", () => {
  const p = create("Тест");
  assert.deepEqual(
    parse(JSON.stringify({ ...p, settings: undefined, schemaVersion: 0 })),
    p,
  );
});
test("merge follows UUIDs, skip and replace conflicts", () => {
  const p = demo(),
    q = structuredClone(p),
    issue = q.items.find((i) => i.kind === 1)!;
  issue.name = "Другая";
  assert.deepEqual(merge(p, q, [issue.id], false), p);
  assert.deepEqual(merge(p, q, [issue.id], true), q);
  const result = merge(create("Копия"), q, [issue.id], false);
  assert.equal(result.items.filter((v) => v.kind === 0).length, 3);
  assert.equal(check(result).filter((e) => !e.warn).length, 0);
});
test("cycles, missing dependencies and invalid ranges", () => {
  const p = demo(),
    a = p.items.find((i) => i.kind === 0 && i.nextId)!,
    b = p.items.find((i) => i.id === a.nextId)!;
  b.nextId = a.id;
  assert.ok(check(p).some((x) => x.msg.includes("Цикл")));
  b.nextId = "";
  a.delay = -1;
  assert.ok(check(p).some((x) => x.msg.includes("интервал")));
  p.items = p.items.filter((i) => i !== b);
  assert.ok(check(p).some((x) => x.msg.includes("Нет объекта")));
});
test("ZIP equals JSON, incomplete selection reports errors", () => {
  const p = demo();
  assert.ok(game(p, [1], "", false).errors.some((x) => !x.warn));
  const { data, errors } = game(p, [0, 1, 2, 3, 4, 5], "", false);
  assert.ok(!errors.some((x) => !x.warn));
  const files = unzipSync(archive(data));
  assert.equal(Object.keys(files).length, 10);
  for (const [k, v] of Object.entries(data))
    assert.deepEqual(JSON.parse(strFromU8(files[k + ".json"])), v);
});
