import type { ParsedArgs } from "../args.js";
import { flagBool } from "../args.js";
import { listItems } from "../store.js";
import { buildPriorityMatrix } from "../priority.js";
import { computeReviewStats, buildDeterministicDiagnosis, buildRecommendations } from "../review.js";
import { formatItemList, heading } from "../format.js";
import { getProvider } from "../llm/index.js";
import { logAction, logUsage } from "../logger.js";

const OPEN_STATUSES = new Set(["novo", "em_andamento", "adiado", "delegado"]);

export function cmdPriorizar(args: ParsedArgs): string {
  const items = listItems((it) => OPEN_STATUSES.has(it.status));
  const matrix = buildPriorityMatrix(items);

  if (flagBool(args.flags, "json")) {
    return JSON.stringify(
      matrix.map((q) => ({ quadrant: q.quadrant, label: q.label, items: q.items })),
      null,
      2,
    );
  }

  const lines: string[] = [heading("Priorizacao (matriz impacto x esforco)")];
  for (const q of matrix) {
    if (q.items.length === 0) continue;
    lines.push("");
    lines.push(`${q.label} (${q.items.length})`);
    lines.push(formatItemList(q.items.slice(0, 10)));
  }
  const semClassificacao = matrix.find((q) => q.quadrant === "sem_classificacao");
  if (semClassificacao && semClassificacao.items.length > 0) {
    lines.push("");
    lines.push(
      `Dica: ${semClassificacao.items.length} item(ns) sem impacto/esforco definidos. ` +
        "Rode `inbox process` ou classifique manualmente para entrarem na matriz.",
    );
  }
  logAction("priorizar", [], `Matriz gerada para ${items.length} itens`);
  return lines.join("\n");
}

export async function cmdRevisao(args: ParsedArgs): Promise<string> {
  const items = listItems();
  const stats = computeReviewStats(items);
  const diagnosis = buildDeterministicDiagnosis(stats);
  const recommendations = buildRecommendations(stats);

  const lines: string[] = [heading("Revisao estrategica")];
  lines.push("");
  lines.push("DIAGNOSTICO");
  lines.push(diagnosis.length ? diagnosis.join("\n") : "Sem dados suficientes ainda.");

  if (recommendations.length > 0) {
    for (const rec of recommendations) {
      lines.push("");
      lines.push(`> ${rec.diagnostico}`);
      lines.push(`RECOMENDACAO: ${rec.recomendacao}`);
      lines.push(`PROXIMA ACAO: ${rec.proximaAcao}`);
    }
  } else {
    lines.push("");
    lines.push("Nenhum padrao preocupante encontrado nos dados atuais.");
  }

  if (flagBool(args.flags, "ai")) {
    const provider = getProvider();
    if (!provider.isAvailable()) {
      lines.push("");
      lines.push(
        "(--ai solicitado, mas ANTHROPIC_API_KEY nao configurada. Dentro do Claude Code, " +
          "peca uma analise adicional diretamente na conversa usando estes dados.)",
      );
    } else {
      const prompt =
        `Estatisticas do inbox pessoal (JSON): ${JSON.stringify(stats.byType)} / status: ` +
        `${JSON.stringify(stats.byStatus)}. Diagnostico automatico ja gerado:\n${diagnosis.join("\n")}\n\n` +
        "Com base APENAS nesses numeros agregados (sem inventar dados), escreva no maximo 3 " +
        "frases adicionais de insight estrategico, em portugues, tom direto.";
      const start = Date.now();
      const result = await provider.complete(prompt, { maxTokens: 300 });
      logUsage({
        operation: "revisao",
        provider: provider.name,
        model: result.model,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        latencyMs: Date.now() - start,
      });
      lines.push("");
      lines.push("INSIGHT ADICIONAL (IA)");
      lines.push(result.text.trim());
    }
  }

  logAction("revisao", [], `Revisao gerada (${items.length} itens, ${recommendations.length} recomendacoes)`);
  return lines.join("\n");
}
