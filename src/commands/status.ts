import type { ParsedArgs } from "../args.js";
import { flagBool } from "../args.js";
import { listItems } from "../store.js";
import { readUsageLog } from "../logger.js";
import { heading } from "../format.js";
import { getPreferences } from "../config.js";

const OPEN_STATUSES = new Set(["novo", "em_andamento", "adiado", "delegado"]);
const STALE_DAYS = getPreferences().staleProjectDays;

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
}

export function cmdStatus(args: ParsedArgs): string {
  const items = listItems();
  const today = new Date().toISOString().slice(0, 10);

  const todayPriority = items.filter(
    (it) => OPEN_STATUSES.has(it.status) && (it.priority === "alta" || (it.dueDate && it.dueDate.slice(0, 10) <= today)),
  ).length;
  const lembretes = items.filter((it) => it.type === "lembrete" && OPEN_STATUSES.has(it.status)).length;
  const aguardandoClassificacao = items.filter((it) => !it.aiProcessed && OPEN_STATUSES.has(it.status)).length;

  const projetos = items.filter((it) => it.type === "projeto");
  const projetosAtivos = projetos.filter((it) => OPEN_STATUSES.has(it.status) && daysSince(it.updatedAt) <= STALE_DAYS);
  const projetosParados = projetos.filter((it) => OPEN_STATUSES.has(it.status) && daysSince(it.updatedAt) > STALE_DAYS);
  const projetosConcluidos = projetos.filter((it) => it.status === "concluido");

  const ideias = items.filter((it) => it.type === "ideia");
  const ideiasNovas = ideias.filter((it) => it.status === "novo");
  const ideiasEmAnalise = ideias.filter((it) => it.status === "em_andamento");
  const ideiasConvertidas = ideias.filter((it) => it.status === "concluido" || it.relatedIds.length > 0);

  if (flagBool(args.flags, "json")) {
    return JSON.stringify(
      {
        totalItems: items.length,
        hoje: { prioritarios: todayPriority, lembretes, aguardandoClassificacao },
        projetos: { ativos: projetosAtivos.length, parados: projetosParados.length, concluidos: projetosConcluidos.length },
        ideias: { novas: ideiasNovas.length, emAnalise: ideiasEmAnalise.length, convertidas: ideiasConvertidas.length },
      },
      null,
      2,
    );
  }

  const lines: string[] = [];
  lines.push("PERSONAL INBOX AI");
  lines.push("");
  lines.push(heading("Hoje"));
  lines.push(`${todayPriority} tarefas prioritarias`);
  lines.push(`${lembretes} lembretes`);
  lines.push(`${aguardandoClassificacao} itens aguardando classificacao`);
  lines.push("");
  lines.push(heading("Projetos"));
  lines.push(`Ativos:      ${projetosAtivos.length}`);
  lines.push(`Parados:     ${projetosParados.length}`);
  lines.push(`Concluidos:  ${projetosConcluidos.length}`);
  lines.push("");
  lines.push(heading("Ideias"));
  lines.push(`Novas:       ${ideiasNovas.length}`);
  lines.push(`Em analise:  ${ideiasEmAnalise.length}`);
  lines.push(`Convertidas: ${ideiasConvertidas.length}`);

  if (projetosParados.length > 0) {
    lines.push("");
    lines.push(`Atencao: voce possui ${projetosParados.length} projeto(s) sem atividade ha mais de ${STALE_DAYS} dias.`);
  }

  return lines.join("\n");
}

export function cmdCusto(args: ParsedArgs): string {
  const entries = readUsageLog();
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const today = entries.filter((e) => now - new Date(e.ts).getTime() < dayMs);
  const last7 = entries.filter((e) => now - new Date(e.ts).getTime() < 7 * dayMs);

  const sum = (list: typeof entries, key: "tokensIn" | "tokensOut") =>
    list.reduce((acc, e) => acc + (e[key] ?? 0), 0);

  if (flagBool(args.flags, "json")) {
    return JSON.stringify(
      {
        hoje: { chamadas: today.length, tokensEntrada: sum(today, "tokensIn"), tokensSaida: sum(today, "tokensOut") },
        ultimos7dias: { chamadas: last7.length },
      },
      null,
      2,
    );
  }

  const lines: string[] = [heading("Uso de IA")];
  lines.push("");
  lines.push("Hoje");
  lines.push(`Chamadas: ${today.length}`);
  lines.push(`Tokens entrada: ${sum(today, "tokensIn")}`);
  lines.push(`Tokens saida: ${sum(today, "tokensOut")}`);
  lines.push("");
  lines.push("Ultimos 7 dias");
  lines.push(`Chamadas: ${last7.length}`);

  if (last7.length > 0) {
    const byOp = new Map<string, number>();
    for (const e of last7) byOp.set(e.operation, (byOp.get(e.operation) ?? 0) + 1);
    lines.push("");
    lines.push("Operacoes que mais utilizaram IA:");
    const sortedOps = [...byOp.entries()].sort((a, b) => b[1] - a[1]);
    for (const [op, count] of sortedOps) {
      const pct = ((count / last7.length) * 100).toFixed(0);
      lines.push(`${op.padEnd(14)} ${pct}%`);
    }
  } else {
    lines.push("");
    lines.push("Nenhuma chamada de IA registrada ainda.");
  }

  lines.push("");
  lines.push("(Metricas de tokens vem diretamente da API. Custo monetario nao e estimado.)");

  return lines.join("\n");
}
