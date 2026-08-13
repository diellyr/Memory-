import type { ParsedArgs } from "../args.js";
import { flagBool, flagStr } from "../args.js";
import { listItems } from "../store.js";
import { formatItemList, heading } from "../format.js";
import { searchItems } from "../search.js";
import { sortByPriority, priorityScore } from "../priority.js";
import { getPreferences } from "../config.js";
import type { Item } from "../types.js";

const OPEN_STATUSES = new Set(["novo", "em_andamento", "adiado", "delegado"]);
const CLOSED_STATUSES = new Set(["arquivado", "descartado"]);

function jsonOut(items: Item[]): string {
  return JSON.stringify(items, null, 2);
}

function isOpen(item: Item): boolean {
  return OPEN_STATUSES.has(item.status);
}

export function cmdInbox(args: ParsedArgs): string {
  const items = listItems((it) => !it.aiProcessed && !CLOSED_STATUSES.has(it.status));
  if (flagBool(args.flags, "json")) return jsonOut(items);
  return heading(`Inbox (${items.length} nao processado(s))`) + "\n" + formatItemList(items, "Inbox vazia. Tudo processado!");
}

export function cmdHoje(args: ParsedArgs): string {
  const today = new Date().toISOString().slice(0, 10);
  const items = listItems((it) => {
    if (!isOpen(it)) return false;
    const overdue = it.dueDate ? it.dueDate.slice(0, 10) <= today : false;
    return overdue || it.priority === "alta";
  });
  const sorted = sortByPriority(items).slice(0, getPreferences().todayListLimit);
  if (flagBool(args.flags, "json")) return jsonOut(sorted);
  return heading(`Hoje (${sorted.length})`) + "\n" + formatItemList(sorted, "Nada urgente para hoje.");
}

function listByType(args: ParsedArgs, types: string[], label: string): string {
  const statusFilter = flagStr(args.flags, "status");
  const showAll = flagBool(args.flags, "todos");
  const items = listItems((it) => {
    if (!types.includes(it.type)) return false;
    if (statusFilter) return it.status === statusFilter;
    return showAll || !CLOSED_STATUSES.has(it.status);
  });
  const sorted = sortByPriority(items);
  if (flagBool(args.flags, "json")) return jsonOut(sorted);
  return heading(`${label} (${sorted.length})`) + "\n" + formatItemList(sorted);
}

export const cmdTarefas = (args: ParsedArgs) => listByType(args, ["tarefa"], "Tarefas");
export const cmdIdeias = (args: ParsedArgs) => listByType(args, ["ideia"], "Ideias");
export const cmdProjetos = (args: ParsedArgs) => listByType(args, ["projeto"], "Projetos");
export const cmdEstudos = (args: ParsedArgs) => listByType(args, ["estudo", "pesquisa"], "Estudos e pesquisas");

export function cmdPendencias(args: ParsedArgs): string {
  const items = listItems((it) => isOpen(it) && !it.nextAction);
  const sorted = sortByPriority(items);
  if (flagBool(args.flags, "json")) return jsonOut(sorted);
  return (
    heading(`Pendencias sem proxima acao (${sorted.length})`) +
    "\n" +
    formatItemList(sorted, "Tudo com proxima acao definida.")
  );
}

export function cmdBuscar(args: ParsedArgs): string {
  const query = args.positional.join(" ").trim();
  if (!query) throw new Error('Uso: inbox buscar "termo de busca"');
  const items = listItems();
  const results = searchItems(items, query);
  if (flagBool(args.flags, "json")) return jsonOut(results.map((r) => r.item));
  if (results.length === 0) return `Nenhum resultado para "${query}".`;
  return (
    heading(`Resultados para "${query}" (${results.length})`) +
    "\n" +
    results.map((r) => `#${r.item.id} [${r.item.type}] ${r.item.title}`).join("\n")
  );
}

export { priorityScore };
