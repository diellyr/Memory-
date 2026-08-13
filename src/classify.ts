import type { ItemType } from "./types.js";

interface Rule {
  type: ItemType;
  patterns: RegExp[];
}

// Heuristica local (sem LLM) para dar um palpite inicial de tipo na captura rapida.
// Fica marcado aiProcessed=false ate ser revisado/enriquecido (via `inbox process`
// ou pela sessao do Claude Code), entao um palpite errado aqui e barato de corrigir.
const RULES: Rule[] = [
  { type: "ideia", patterns: [/^ideia\b/i, /\bideia (de|para)\b/i] },
  { type: "estudo", patterns: [/^estudar\b/i, /^aprender\b/i, /\bestudar sobre\b/i] },
  { type: "pesquisa", patterns: [/^pesquisar\b/i, /^investigar\b/i, /^buscar informa/i] },
  { type: "lembrete", patterns: [/^lembrar\b/i, /^lembrete\b/i, /^n[ãa]o esquecer\b/i] },
  { type: "decisao", patterns: [/^decidir\b/i, /^decis[ãa]o\b/i] },
  { type: "projeto", patterns: [/^projeto\b/i, /^criar projeto\b/i] },
  {
    type: "tarefa",
    patterns: [/^verificar\b/i, /^fazer\b/i, /^enviar\b/i, /^corrigir\b/i, /^revisar\b/i, /^atualizar\b/i],
  },
];

export function guessType(content: string): ItemType {
  const text = content.trim();
  for (const rule of RULES) {
    if (rule.patterns.some((re) => re.test(text))) return rule.type;
  }
  return "nota";
}

export function stripTypePrefix(content: string, type: ItemType): string {
  const prefixes: Partial<Record<ItemType, RegExp>> = {
    ideia: /^ideia\s*[:\-]?\s*/i,
    estudo: /^(estudar|aprender)\s*[:\-]?\s*/i,
    pesquisa: /^(pesquisar|investigar)\s*[:\-]?\s*/i,
    lembrete: /^(lembrar|lembrete)\s*[:\-]?\s*/i,
    decisao: /^(decidir|decis[ãa]o)\s*[:\-]?\s*/i,
    projeto: /^projeto\s*[:\-]?\s*/i,
  };
  const re = prefixes[type];
  if (!re) return content;
  const stripped = content.replace(re, "").trim();
  return stripped.length > 0 ? stripped : content;
}
