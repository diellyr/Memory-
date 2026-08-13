import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { useTempDataDir } from "./helpers.js";

useTempDataDir();
const { createItem, getItem, updateItem, archiveItem, listItems, relateItems, mergeItems, saveItems, loadItems } =
  await import("../src/store.js");
const { ITEMS_FILE } = await import("../src/paths.js");

test("createItem persiste e gera id incremental", () => {
  const a = createItem({ content: "primeiro item" });
  const b = createItem({ content: "segundo item" });
  assert.equal(a.id, 1);
  assert.equal(b.id, 2);
  assert.equal(a.status, "novo");
  assert.equal(a.aiProcessed, false);
});

test("getItem le um item existente e retorna undefined para inexistente", () => {
  const created = createItem({ content: "buscar este" });
  assert.equal(getItem(created.id)?.content, "buscar este");
  assert.equal(getItem(999999), undefined);
});

test("updateItem atualiza campos e updatedAt sem alterar createdAt/id", async () => {
  const created = createItem({ content: "atualizar este" });
  await new Promise((r) => setTimeout(r, 5));
  const updated = updateItem(created.id, { priority: "alta" });
  assert.equal(updated.id, created.id);
  assert.equal(updated.createdAt, created.createdAt);
  assert.equal(updated.priority, "alta");
  assert.notEqual(updated.updatedAt, created.updatedAt);
});

test("updateItem lanca erro para id inexistente", () => {
  assert.throws(() => updateItem(424242, { priority: "alta" }));
});

test("archiveItem marca status como arquivado", () => {
  const created = createItem({ content: "arquivar este" });
  const archived = archiveItem(created.id);
  assert.equal(archived.status, "arquivado");
});

test("listItems filtra corretamente", () => {
  createItem({ content: "tarefa filtravel", type: "tarefa" });
  const tarefas = listItems((it) => it.type === "tarefa");
  assert.ok(tarefas.every((it) => it.type === "tarefa"));
  assert.ok(tarefas.length > 0);
});

test("relateItems cria relacao bidirecional", () => {
  const a = createItem({ content: "relacionar a" });
  const b = createItem({ content: "relacionar b" });
  relateItems(a.id, b.id);
  assert.ok(getItem(a.id)!.relatedIds.includes(b.id));
  assert.ok(getItem(b.id)!.relatedIds.includes(a.id));
});

test("mergeItems arquiva a origem e relaciona com o destino", () => {
  const source = createItem({ content: "origem da mesclagem" });
  const target = createItem({ content: "destino da mesclagem" });
  const merged = mergeItems(source.id, target.id);
  assert.equal(merged.id, target.id);
  assert.ok(merged.content.includes("origem da mesclagem"));
  assert.equal(getItem(source.id)!.status, "arquivado");
});

test("persistencia sobrevive a um novo load (grava em disco)", () => {
  const created = createItem({ content: "persistir isso" });
  const reloaded = loadItems();
  assert.ok(reloaded.some((it) => it.id === created.id && it.content === "persistir isso"));
});

test("dados invalidos no arquivo sao ignorados sem derrubar o processo", () => {
  saveItems([{ id: 1, content: "ok", title: "ok", type: "nota", status: "novo", createdAt: "x", updatedAt: "x", tags: [], relatedIds: [] } as any]);
  fs.writeFileSync(
    ITEMS_FILE,
    JSON.stringify([
      { id: 1, content: "valido", title: "valido", type: "nota", status: "novo", createdAt: "x", updatedAt: "x", tags: [], relatedIds: [] },
      { id: 2, foo: "bar" },
      "isso nao e um item",
    ]),
  );
  const items = loadItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].id, 1);
});

test("JSON corrompido no arquivo lanca erro claro em vez de travar silenciosamente", () => {
  fs.writeFileSync(ITEMS_FILE, "{ isso nao e json valido");
  assert.throws(() => loadItems(), /JSON invalido/);
  fs.writeFileSync(ITEMS_FILE, "[]\n");
});
