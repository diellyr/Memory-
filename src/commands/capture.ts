import type { ParsedArgs } from "../args.js";
import { flagStr } from "../args.js";
import { createItem, listItems, updateItem, getItem } from "../store.js";
import { findDuplicates } from "../dedupe.js";
import { guessType, stripTypePrefix } from "../classify.js";
import { formatItemDetail } from "../format.js";
import { logAction, logUsage } from "../logger.js";
import { getProvider } from "../llm/index.js";
import {
  ITEM_TYPES,
  PRIORITIES,
  LEVELS,
  type Item,
  type ItemType,
  type Priority,
  type Level,
} from "../types.js";

function isItemType(v: string | undefined): v is ItemType {
  return typeof v === "string" && (ITEM_TYPES as readonly string[]).includes(v);
}
function isPriority(v: string | undefined): v is Priority {
  return typeof v === "string" && (PRIORITIES as readonly string[]).includes(v);
}
function isLevel(v: string | undefined): v is Level {
  return typeof v === "string" && (LEVELS as readonly string[]).includes(v);
}

export function cmdAdd(args: ParsedArgs): string {
  const content = args.positional.join(" ").trim();
  if (!content) {
    throw new Error('Conteudo vazio. Uso: inbox add "texto a capturar" [--tipo=ideia] [--area=...] ...');
  }

  const tipoFlag = flagStr(args.flags, "tipo");
  if (tipoFlag && !isItemType(tipoFlag)) {
    throw new Error(`Tipo invalido: ${tipoFlag}. Use um de: ${ITEM_TYPES.join(", ")}`);
  }
  const type: ItemType = isItemType(tipoFlag) ? tipoFlag : guessType(content);

  const priorityFlag = flagStr(args.flags, "prioridade");
  if (priorityFlag && !isPriority(priorityFlag)) {
    throw new Error(`Prioridade invalida: ${priorityFlag}. Use uma de: ${PRIORITIES.join(", ")}`);
  }

  const tagsFlag = flagStr(args.flags, "tags");
  const tags = tagsFlag ? tagsFlag.split(",").map((t) => t.trim()).filter(Boolean) : [];

  const titleSource = stripTypePrefix(content, type);

  const existing = listItems();
  const duplicates = findDuplicates(content, existing);

  const item = createItem({
    content,
    title: titleSource.length <= 80 ? titleSource : undefined,
    type,
    area: flagStr(args.flags, "area"),
    project: flagStr(args.flags, "projeto"),
    tags,
    priority: isPriority(priorityFlag) ? priorityFlag : undefined,
    dueDate: flagStr(args.flags, "prazo"),
    origin: "cli",
  });

  logAction("add", args.positional, `Item #${item.id} criado (tipo=${item.type})`);

  const lines: string[] = [];
  lines.push("Capturado");
  lines.push("");
  lines.push(`"${item.title}"`);
  lines.push("");
  lines.push(`Tipo: ${item.type}`);
  if (item.priority) lines.push(`Prioridade: ${item.priority}`);
  lines.push(`ID: #${item.id}`);

  if (duplicates.length > 0) {
    lines.push("");
    lines.push("Possivel duplicidade encontrada:");
    for (const dup of duplicates.slice(0, 3)) {
      lines.push(`  #${dup.item.id} ${dup.item.title} (similaridade ${(dup.score * 100).toFixed(0)}%)`);
    }
    lines.push(`Use: inbox relacionar ${item.id} <id> | inbox mesclar ${item.id} <id>`);
  }

  return lines.join("\n");
}

const ENRICH_KEYS = [
  "title",
  "summary",
  "type",
  "area",
  "project",
  "tags",
  "priority",
  "impact",
  "effort",
  "nextAction",
  "dueDate",
] as const;

export function cmdEnrich(args: ParsedArgs): string {
  const idStr = args.positional[0];
  const id = Number(idStr);
  if (!idStr || Number.isNaN(id)) throw new Error("Uso: inbox enrich <id> --json '{...}'");
  const jsonFlag = flagStr(args.flags, "json");
  if (!jsonFlag) throw new Error("Uso: inbox enrich <id> --json '{...campos...}'");

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonFlag);
  } catch (err) {
    throw new Error(`JSON invalido: ${(err as Error).message}`);
  }

  const patch: Partial<Item> = {};
  for (const key of ENRICH_KEYS) {
    if (!(key in parsed)) continue;
    const value = parsed[key];
    if (key === "type" && !isItemType(value as string)) {
      throw new Error(`Tipo invalido: ${value}`);
    }
    if (key === "priority" && value !== undefined && !isPriority(value as string)) {
      throw new Error(`Prioridade invalida: ${value}`);
    }
    if ((key === "impact" || key === "effort") && value !== undefined && !isLevel(value as string)) {
      throw new Error(`Valor invalido para ${key}: ${value}`);
    }
    if (key === "tags" && !Array.isArray(value)) {
      throw new Error("tags deve ser um array de strings");
    }
    (patch as Record<string, unknown>)[key] = value;
  }
  patch.aiProcessed = true;

  const updated = updateItem(id, patch);
  logAction("enrich", [idStr], `Item #${id} enriquecido pela IA`);
  return formatItemDetail(updated);
}

interface BatchClassification {
  id: number;
  type?: string;
  area?: string;
  project?: string;
  tags?: string[];
  priority?: string;
  impact?: string;
  effort?: string;
  summary?: string;
  nextAction?: string;
}

export async function cmdProcess(args: ParsedArgs): Promise<string> {
  const limitFlag = flagStr(args.flags, "limit");
  const limit = limitFlag ? parseInt(limitFlag, 10) : 20;

  const pending = listItems(
    (it) => !it.aiProcessed && it.status !== "arquivado" && it.status !== "descartado",
  ).slice(0, limit);

  if (pending.length === 0) {
    return "Nenhum item pendente de processamento.";
  }

  const provider = getProvider();
  if (!provider.isAvailable()) {
    return [
      `${pending.length} item(ns) pendente(s) de classificacao por IA.`,
      "",
      "ANTHROPIC_API_KEY nao configurada, entao `inbox process` (chamada de API em lote) nao esta disponivel.",
      "Alternativas:",
      "  1. Configure ANTHROPIC_API_KEY no .env para processar em lote (barato, poucos tokens por item).",
      "  2. Dentro de uma sessao do Claude Code, peca para classificar os itens do /inbox e usar",
      "     `inbox enrich <id> --json '{...}'` para salvar o resultado (sem custo extra de API).",
    ].join("\n");
  }

  const listForPrompt = pending
    .map((it) => `- id=${it.id} tipo_atual=${it.type} conteudo="${it.content.replace(/"/g, "'")}"`)
    .join("\n");

  const system =
    "Voce classifica itens de um inbox pessoal. Responda APENAS com um array JSON valido, " +
    "sem markdown, sem explicacoes. Cada elemento deve ter: id (number), type (um de: " +
    "tarefa, ideia, projeto, estudo, pesquisa, lembrete, decisao, nota), area (string curta, " +
    "opcional), tags (array de strings curtas, opcional), priority (alta|media|baixa, opcional), " +
    "impact (alto|medio|baixo, opcional), effort (alto|medio|baixo, opcional), summary (1-2 frases, " +
    "opcional), nextAction (1 frase acionavel, opcional).";

  const start = Date.now();
  const result = await provider.complete(listForPrompt, { system, maxTokens: 2048 });
  const latencyMs = Date.now() - start;

  logUsage({
    operation: "classificacao",
    provider: provider.name,
    model: result.model,
    tokensIn: result.tokensIn,
    tokensOut: result.tokensOut,
    latencyMs,
  });

  let classifications: BatchClassification[];
  try {
    const jsonMatch = result.text.match(/\[[\s\S]*\]/);
    classifications = JSON.parse(jsonMatch ? jsonMatch[0] : result.text);
  } catch (err) {
    throw new Error(
      `Nao foi possivel interpretar a resposta da IA como JSON: ${(err as Error).message}\n` +
        `Resposta bruta: ${result.text.slice(0, 500)}`,
    );
  }

  const validIds = new Set(pending.map((it) => it.id));
  let processedCount = 0;
  const summaryLines: string[] = [];
  for (const c of classifications) {
    if (!validIds.has(c.id)) continue;
    const patch: Partial<Item> = { aiProcessed: true };
    if (isItemType(c.type)) patch.type = c.type;
    if (c.area) patch.area = c.area;
    if (c.project) patch.project = c.project;
    if (Array.isArray(c.tags)) patch.tags = c.tags;
    if (isPriority(c.priority)) patch.priority = c.priority;
    if (isLevel(c.impact)) patch.impact = c.impact;
    if (isLevel(c.effort)) patch.effort = c.effort;
    if (c.summary) patch.summary = c.summary;
    if (c.nextAction) patch.nextAction = c.nextAction;
    const updated = updateItem(c.id, patch);
    processedCount++;
    summaryLines.push(`  #${updated.id} -> ${updated.type}${updated.priority ? `, prioridade ${updated.priority}` : ""}`);
  }

  logAction("process", [], `${processedCount} item(ns) processado(s) via IA`);

  return [
    `${processedCount}/${pending.length} item(ns) processado(s) via IA (${provider.name}).`,
    ...summaryLines,
    `Tokens: entrada=${result.tokensIn ?? "?"} saida=${result.tokensOut ?? "?"}`,
  ].join("\n");
}

export function requireItem(id: number): Item {
  const item = getItem(id);
  if (!item) throw new Error(`Item #${id} nao encontrado.`);
  return item;
}
