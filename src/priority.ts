import type { Item, Level } from "./types.js";

export type PriorityQuadrant =
  | "quick_win"
  | "projeto_estrategico"
  | "fazer_quando_houver_tempo"
  | "questionar_ou_eliminar"
  | "sem_classificacao";

const QUADRANT_LABELS: Record<PriorityQuadrant, string> = {
  quick_win: "Quick Win",
  projeto_estrategico: "Projeto estrategico",
  fazer_quando_houver_tempo: "Fazer quando houver tempo",
  questionar_ou_eliminar: "Questionar ou eliminar",
  sem_classificacao: "Sem classificacao (impacto/esforco ausente)",
};

export function quadrantLabel(q: PriorityQuadrant): string {
  return QUADRANT_LABELS[q];
}

// Tabela explicita para as 9 combinacoes possiveis de impacto x esforco.
// impacto medio + esforco baixo ainda vale a pena (quick win: e barato).
// impacto alto + esforco medio ainda e estrategico (nao e um quick win).
const MATRIX: Record<Level, Record<Level, PriorityQuadrant>> = {
  alto: { baixo: "quick_win", medio: "projeto_estrategico", alto: "projeto_estrategico" },
  medio: { baixo: "quick_win", medio: "fazer_quando_houver_tempo", alto: "questionar_ou_eliminar" },
  baixo: { baixo: "fazer_quando_houver_tempo", medio: "questionar_ou_eliminar", alto: "questionar_ou_eliminar" },
};

export function classifyQuadrant(impact?: Level, effort?: Level): PriorityQuadrant {
  if (!impact || !effort) return "sem_classificacao";
  return MATRIX[impact][effort];
}

const LEVEL_SCORE: Record<Level, number> = { alto: 3, medio: 2, baixo: 1 };
const PRIORITY_SCORE: Record<string, number> = { alta: 3, media: 2, baixa: 1 };

function daysUntil(dueDate?: string): number | undefined {
  if (!dueDate) return undefined;
  const due = new Date(dueDate).getTime();
  if (Number.isNaN(due)) return undefined;
  return Math.ceil((due - Date.now()) / (1000 * 60 * 60 * 24));
}

function urgencyScore(dueDate?: string): number {
  const days = daysUntil(dueDate);
  if (days === undefined) return 0;
  if (days <= 0) return 4;
  if (days <= 2) return 3;
  if (days <= 7) return 2;
  if (days <= 30) return 1;
  return 0;
}

/**
 * Score deterministico simples para ordenacao. Nao substitui julgamento humano,
 * apenas evita que o usuario tenha que reordenar manualmente listas grandes.
 */
export function priorityScore(item: Item): number {
  const impact = item.impact ? LEVEL_SCORE[item.impact] : 0;
  const effortPenalty = item.effort ? LEVEL_SCORE[item.effort] : 0;
  const priority = item.priority ? PRIORITY_SCORE[item.priority] : 0;
  const urgency = urgencyScore(item.dueDate);
  return impact * 2 + priority * 2 + urgency * 2 - effortPenalty;
}

export function sortByPriority(items: Item[]): Item[] {
  return [...items].sort((a, b) => priorityScore(b) - priorityScore(a));
}

export interface QuadrantReport {
  quadrant: PriorityQuadrant;
  label: string;
  items: Item[];
}

export function buildPriorityMatrix(items: Item[]): QuadrantReport[] {
  const order: PriorityQuadrant[] = [
    "quick_win",
    "projeto_estrategico",
    "fazer_quando_houver_tempo",
    "questionar_ou_eliminar",
    "sem_classificacao",
  ];
  const buckets = new Map<PriorityQuadrant, Item[]>(order.map((q) => [q, []]));
  for (const item of items) {
    const q = classifyQuadrant(item.impact, item.effort);
    buckets.get(q)!.push(item);
  }
  return order.map((quadrant) => ({
    quadrant,
    label: quadrantLabel(quadrant),
    items: sortByPriority(buckets.get(quadrant) ?? []),
  }));
}
