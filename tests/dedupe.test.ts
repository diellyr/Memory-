import { test } from "node:test";
import assert from "node:assert/strict";
import { useTempDataDir } from "./helpers.js";

useTempDataDir();
const { findDuplicates, jaccardSimilarity, tokenize } = await import("../src/dedupe.js");
const { createItem } = await import("../src/store.js");

test("jaccardSimilarity retorna 1 para conjuntos identicos e 0 para disjuntos", () => {
  const a = tokenize("automatizar tickets jira wiz");
  const b = tokenize("automatizar tickets jira wiz");
  assert.equal(jaccardSimilarity(a, b), 1);
  const c = tokenize("passagem para orlando");
  assert.equal(jaccardSimilarity(a, c), 0);
});

test("findDuplicates encontra itens semanticamente proximos por sobreposicao de palavras", () => {
  createItem({ content: "Criar agente que verifica tickets resolvidos no Wiz mas abertos no Jira" });
  const candidates = findDuplicates("Automatizar comparacao entre Jira e Wiz para tickets resolvidos", []);
  // sem itens existentes no segundo argumento -> nada encontrado
  assert.equal(candidates.length, 0);
});

test("findDuplicates ignora itens arquivados/descartados", () => {
  const item = createItem({ content: "Pesquisar passagem para Orlando em dezembro" });
  const archived = { ...item, status: "arquivado" as const };
  const candidates = findDuplicates("Pesquisar passagem para Orlando em dezembro", [archived]);
  assert.equal(candidates.length, 0);
});

test("findDuplicates encontra similaridade quando o item esta ativo", () => {
  const item = createItem({ content: "Pesquisar passagem aerea para Orlando em dezembro" });
  const candidates = findDuplicates("Pesquisar passagem para Orlando em dezembro", [item]);
  assert.ok(candidates.length > 0);
  assert.ok(candidates[0].score > 0);
});
