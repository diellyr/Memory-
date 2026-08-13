import { test } from "node:test";
import assert from "node:assert/strict";
import { useTempDataDir } from "./helpers.js";

useTempDataDir();
const { searchItems } = await import("../src/search.js");
const { createItem } = await import("../src/store.js");

test("searchItems encontra por titulo, conteudo e tags", () => {
  const a = createItem({ content: "Verificar certificacao AWS", tags: ["carreira"] });
  const b = createItem({ content: "Pesquisar passagem para Orlando" });
  const results = searchItems([a, b], "aws");
  assert.equal(results.length, 1);
  assert.equal(results[0].item.id, a.id);
});

test("searchItems retorna vazio para query vazia", () => {
  const a = createItem({ content: "algo qualquer" });
  assert.deepEqual(searchItems([a], "   "), []);
});

test("searchItems ordena por relevancia (mais tokens em comum primeiro)", () => {
  const a = createItem({ content: "estudar agentes de IA" });
  const b = createItem({ content: "estudar agentes de IA para automacao pessoal" });
  const results = searchItems([a, b], "agentes de IA automacao");
  assert.equal(results[0].item.id, b.id);
});
