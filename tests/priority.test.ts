import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyQuadrant, sortByPriority, buildPriorityMatrix } from "../src/priority.js";
import type { Item } from "../src/types.js";

test("classifyQuadrant aplica a matriz impacto x esforco corretamente", () => {
  assert.equal(classifyQuadrant("alto", "baixo"), "quick_win");
  assert.equal(classifyQuadrant("alto", "alto"), "projeto_estrategico");
  assert.equal(classifyQuadrant("baixo", "baixo"), "fazer_quando_houver_tempo");
  assert.equal(classifyQuadrant("baixo", "alto"), "questionar_ou_eliminar");
  assert.equal(classifyQuadrant(undefined, "alto"), "sem_classificacao");
  assert.equal(classifyQuadrant("alto", undefined), "sem_classificacao");
});

function makeItem(overrides: Partial<Item>): Item {
  return {
    id: 1,
    content: "x",
    title: "x",
    type: "tarefa",
    status: "novo",
    tags: [],
    relatedIds: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    origin: "cli",
    aiProcessed: false,
    ...overrides,
  };
}

test("sortByPriority ordena prioridade alta antes de baixa", () => {
  const low = makeItem({ id: 1, priority: "baixa" });
  const high = makeItem({ id: 2, priority: "alta" });
  const sorted = sortByPriority([low, high]);
  assert.equal(sorted[0].id, 2);
});

test("sortByPriority da prioridade a itens com prazo vencido", () => {
  const noDue = makeItem({ id: 1 });
  const overdue = makeItem({ id: 2, dueDate: "2020-01-01" });
  const sorted = sortByPriority([noDue, overdue]);
  assert.equal(sorted[0].id, 2);
});

test("buildPriorityMatrix agrupa itens sem impacto/esforco em sem_classificacao", () => {
  const item = makeItem({ id: 1 });
  const matrix = buildPriorityMatrix([item]);
  const bucket = matrix.find((q) => q.quadrant === "sem_classificacao");
  assert.equal(bucket?.items.length, 1);
});
