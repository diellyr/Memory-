import type { Item } from "./types.js";
import { findAllDuplicateClusters } from "./dedupe.js";
import { getPreferences } from "./config.js";

const STALE_DAYS = getPreferences().staleProjectDays;
const OPEN_STATUSES = new Set(["novo", "em_andamento", "adiado", "delegado"]);

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
}

export interface ReviewStats {
  totalItems: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  openIdeas: Item[];
  ideasWithoutNextAction: Item[];
  activeProjects: Item[];
  staleProjects: Item[];
  completedProjects: Item[];
  staleItems: Item[];
  itemsWithoutNextAction: Item[];
  duplicateClusters: { items: Item[]; score: number }[];
}

export function computeReviewStats(items: Item[]): ReviewStats {
  const byType: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  for (const item of items) {
    byType[item.type] = (byType[item.type] ?? 0) + 1;
    byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;
  }

  const openIdeas = items.filter((it) => it.type === "ideia" && OPEN_STATUSES.has(it.status));
  const ideasWithoutNextAction = openIdeas.filter((it) => !it.nextAction);

  const projects = items.filter((it) => it.type === "projeto");
  const activeProjects = projects.filter((it) => OPEN_STATUSES.has(it.status));
  const staleProjects = activeProjects.filter((it) => daysSince(it.updatedAt) > STALE_DAYS);
  const completedProjects = projects.filter((it) => it.status === "concluido");

  const openItems = items.filter((it) => OPEN_STATUSES.has(it.status));
  const staleItems = openItems.filter((it) => daysSince(it.updatedAt) > STALE_DAYS);
  const itemsWithoutNextAction = openItems.filter((it) => !it.nextAction);

  const duplicateClusters = findAllDuplicateClusters(items);

  return {
    totalItems: items.length,
    byType,
    byStatus,
    openIdeas,
    ideasWithoutNextAction,
    activeProjects,
    staleProjects,
    completedProjects,
    staleItems,
    itemsWithoutNextAction,
    duplicateClusters,
  };
}

/** Diagnostico textual determinístico, sem chamada a LLM. */
export function buildDeterministicDiagnosis(stats: ReviewStats): string[] {
  const lines: string[] = [];

  lines.push(`Voce possui ${stats.totalItems} itens registrados.`);

  if (stats.openIdeas.length > 0) {
    lines.push(`Voce possui ${stats.openIdeas.length} ideias em aberto.`);
    if (stats.ideasWithoutNextAction.length > 0) {
      lines.push(
        `${stats.ideasWithoutNextAction.length} delas nunca receberam uma proxima acao.`,
      );
    }
  }

  if (stats.duplicateClusters.length > 0) {
    lines.push(
      `Existem ${stats.duplicateClusters.length} pares de itens com forte semelhanca de conteudo ` +
        `(possiveis duplicidades ou itens do mesmo projeto).`,
    );
  }

  const startedRecently = stats.activeProjects.length;
  const completed = stats.completedProjects.length;
  if (startedRecently > 0) {
    lines.push(
      `Existem ${startedRecently} projetos ativos e ${completed} projeto(s) concluido(s) no total.`,
    );
  }

  if (stats.staleProjects.length > 0) {
    lines.push(
      `${stats.staleProjects.length} projeto(s) sem atualizacao ha mais de ${STALE_DAYS} dias.`,
    );
  }

  if (stats.itemsWithoutNextAction.length > 0) {
    lines.push(
      `${stats.itemsWithoutNextAction.length} itens em aberto nao possuem proxima acao definida.`,
    );
  }

  return lines;
}

export interface Recommendation {
  diagnostico: string;
  recomendacao: string;
  proximaAcao: string;
}

/** Recomendacoes objetivas baseadas em regras simples sobre os dados. */
export function buildRecommendations(stats: ReviewStats): Recommendation[] {
  const recs: Recommendation[] = [];

  if (stats.activeProjects.length > completedThreshold(stats) && stats.activeProjects.length >= 3) {
    const candidates = stats.activeProjects.slice(0, 2).map((p) => `#${p.id} ${p.title}`);
    recs.push({
      diagnostico: `Voce esta acumulando projetos (${stats.activeProjects.length} ativos) mais rapido do que consegue concluir (${stats.completedProjects.length} concluidos).`,
      recomendacao: "Nao iniciar novos projetos ate concluir ou abandonar explicitamente pelo menos dois dos projetos atuais.",
      proximaAcao: `Escolha entre ${candidates.join(" e ")} para ser sua prioridade principal.`,
    });
  }

  if (stats.staleProjects.length > 0) {
    recs.push({
      diagnostico: `${stats.staleProjects.length} projeto(s) sem atividade ha mais de ${STALE_DAYS} dias.`,
      recomendacao: "Decida explicitamente: retomar, pausar formalmente ou arquivar.",
      proximaAcao: `Revise: ${stats.staleProjects.map((p) => `#${p.id} ${p.title}`).join(", ")}.`,
    });
  }

  if (stats.ideasWithoutNextAction.length >= 5) {
    recs.push({
      diagnostico: `${stats.ideasWithoutNextAction.length} ideias nunca receberam uma proxima acao.`,
      recomendacao: "Ideias sem proxima acao tendem a ser esquecidas. Defina uma acao minima ou arquive.",
      proximaAcao: "Rode `/priorizar` para identificar as ideias de maior impacto e defina a proxima acao delas.",
    });
  }

  if (stats.duplicateClusters.length > 0) {
    const top = stats.duplicateClusters[0];
    recs.push({
      diagnostico: `Itens #${top.items[0].id} e #${top.items[1].id} parecem estar relacionados (similaridade ${(top.score * 100).toFixed(0)}%).`,
      recomendacao: "Relacione ou mescle os itens para evitar trabalho duplicado.",
      proximaAcao: `Rode \`inbox relacionar ${top.items[0].id} ${top.items[1].id}\` ou \`inbox mesclar ${top.items[0].id} ${top.items[1].id}\`.`,
    });
  }

  return recs;
}

function completedThreshold(stats: ReviewStats): number {
  return stats.completedProjects.length + 1;
}
