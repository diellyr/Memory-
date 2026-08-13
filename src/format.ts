import type { Item } from "./types.js";

const TYPE_LABEL: Record<string, string> = {
  tarefa: "Tarefa",
  ideia: "Ideia",
  projeto: "Projeto",
  estudo: "Estudo",
  pesquisa: "Pesquisa",
  lembrete: "Lembrete",
  decisao: "Decisao",
  nota: "Nota",
};

export function formatItemLine(item: Item): string {
  const flags: string[] = [];
  if (!item.aiProcessed) flags.push("*");
  if (item.priority === "alta") flags.push("!");
  const flagStr = flags.length ? ` ${flags.join("")}` : "";
  return `#${item.id}${flagStr} [${TYPE_LABEL[item.type] ?? item.type}] ${item.title}`;
}

export function formatItemList(items: Item[], emptyMessage = "Nenhum item encontrado."): string {
  if (items.length === 0) return emptyMessage;
  return items.map(formatItemLine).join("\n");
}

export function formatItemDetail(item: Item): string {
  const lines: string[] = [];
  lines.push(`#${item.id} - ${item.title}`);
  lines.push(`Tipo: ${TYPE_LABEL[item.type] ?? item.type}`);
  if (item.area) lines.push(`Area: ${item.area}`);
  if (item.project) lines.push(`Projeto: ${item.project}`);
  if (item.priority) lines.push(`Prioridade: ${item.priority}`);
  if (item.impact) lines.push(`Impacto: ${item.impact}`);
  if (item.effort) lines.push(`Esforco: ${item.effort}`);
  lines.push(`Status: ${item.status}`);
  if (item.tags.length) lines.push(`Tags: ${item.tags.join(", ")}`);
  if (item.summary) lines.push(`\nResumo:\n${item.summary}`);
  else lines.push(`\nConteudo:\n${item.content}`);
  if (item.nextAction) lines.push(`\nProxima acao:\n${item.nextAction}`);
  if (item.dueDate) lines.push(`Prazo: ${item.dueDate}`);
  if (item.relatedIds.length) lines.push(`Relacionados: ${item.relatedIds.map((id) => `#${id}`).join(", ")}`);
  lines.push(`\nCriado em: ${item.createdAt}`);
  lines.push(`Atualizado em: ${item.updatedAt}`);
  lines.push(`Processado por IA: ${item.aiProcessed ? "sim" : "nao"}`);
  return lines.join("\n");
}

export function heading(text: string): string {
  const bar = "-".repeat(Math.min(text.length, 24));
  return `${text}\n${bar}`;
}
