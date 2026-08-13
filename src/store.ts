import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, ITEMS_FILE } from "./paths.js";
import type { Item, NewItemInput, ItemStatus } from "./types.js";

function ensureDataFile(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ITEMS_FILE)) {
    fs.writeFileSync(ITEMS_FILE, "[]\n", "utf8");
  }
}

function readRaw(): unknown {
  ensureDataFile();
  const raw = fs.readFileSync(ITEMS_FILE, "utf8").trim();
  if (raw === "") return [];
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(
      `Falha ao ler ${ITEMS_FILE}: JSON invalido (${(err as Error).message}). ` +
        `Verifique o arquivo manualmente antes de continuar.`,
    );
  }
}

function isValidItem(value: unknown): value is Item {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    typeof v.content === "string" &&
    typeof v.title === "string" &&
    typeof v.type === "string" &&
    typeof v.status === "string" &&
    typeof v.createdAt === "string" &&
    typeof v.updatedAt === "string" &&
    Array.isArray(v.tags) &&
    Array.isArray(v.relatedIds)
  );
}

export function loadItems(): Item[] {
  const raw = readRaw();
  if (!Array.isArray(raw)) {
    throw new Error(`Formato invalido em ${ITEMS_FILE}: esperado um array de itens.`);
  }
  const valid: Item[] = [];
  for (const entry of raw) {
    if (isValidItem(entry)) valid.push(entry);
  }
  return valid;
}

export function saveItems(items: Item[]): void {
  ensureDataFile();
  const tmpFile = path.join(DATA_DIR, `.items.json.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2) + "\n", "utf8");
  fs.renameSync(tmpFile, ITEMS_FILE);
}

function nextId(items: Item[]): number {
  return items.reduce((max, it) => Math.max(max, it.id), 0) + 1;
}

function deriveTitle(content: string): string {
  const trimmed = content.trim().replace(/\s+/g, " ");
  if (trimmed.length <= 80) return trimmed;
  return trimmed.slice(0, 77) + "...";
}

export function createItem(input: NewItemInput): Item {
  const items = loadItems();
  const now = new Date().toISOString();
  const item: Item = {
    id: nextId(items),
    content: input.content,
    title: input.title ?? deriveTitle(input.content),
    summary: input.summary,
    type: input.type ?? "nota",
    area: input.area,
    project: input.project,
    tags: input.tags ?? [],
    priority: input.priority,
    impact: input.impact,
    effort: input.effort,
    status: "novo",
    nextAction: input.nextAction,
    createdAt: now,
    updatedAt: now,
    dueDate: input.dueDate,
    origin: input.origin ?? "cli",
    relatedIds: [],
    aiProcessed: false,
  };
  items.push(item);
  saveItems(items);
  return item;
}

export function getItem(id: number): Item | undefined {
  return loadItems().find((it) => it.id === id);
}

export function updateItem(id: number, patch: Partial<Item>): Item {
  const items = loadItems();
  const idx = items.findIndex((it) => it.id === id);
  if (idx === -1) throw new Error(`Item #${id} nao encontrado.`);
  const updated: Item = {
    ...items[idx],
    ...patch,
    id: items[idx].id,
    createdAt: items[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };
  items[idx] = updated;
  saveItems(items);
  return updated;
}

export function setStatus(id: number, status: ItemStatus): Item {
  return updateItem(id, { status });
}

export function archiveItem(id: number): Item {
  return setStatus(id, "arquivado");
}

export function relateItems(id1: number, id2: number): [Item, Item] {
  if (id1 === id2) throw new Error("Nao e possivel relacionar um item com ele mesmo.");
  const a = getItem(id1);
  const b = getItem(id2);
  if (!a) throw new Error(`Item #${id1} nao encontrado.`);
  if (!b) throw new Error(`Item #${id2} nao encontrado.`);
  const aRelated = a.relatedIds.includes(id2) ? a.relatedIds : [...a.relatedIds, id2];
  const bRelated = b.relatedIds.includes(id1) ? b.relatedIds : [...b.relatedIds, id1];
  const updatedA = updateItem(id1, { relatedIds: aRelated });
  const updatedB = updateItem(id2, { relatedIds: bRelated });
  return [updatedA, updatedB];
}

export function mergeItems(sourceId: number, targetId: number): Item {
  const source = getItem(sourceId);
  const target = getItem(targetId);
  if (!source) throw new Error(`Item #${sourceId} nao encontrado.`);
  if (!target) throw new Error(`Item #${targetId} nao encontrado.`);
  relateItems(sourceId, targetId);
  const mergedContent = `${target.content}\n\n[mesclado de #${sourceId}]: ${source.content}`;
  const updatedTarget = updateItem(targetId, { content: mergedContent });
  updateItem(sourceId, { status: "arquivado", nextAction: `Mesclado em #${targetId}` });
  return updatedTarget;
}

export function listItems(filter?: (item: Item) => boolean): Item[] {
  const items = loadItems();
  return filter ? items.filter(filter) : items;
}
