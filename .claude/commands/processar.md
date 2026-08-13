---
description: Classifica itens pendentes usando seu proprio raciocinio (sem custo de API)
allowed-tools: Bash(npx tsx src/cli.ts inbox:*), Bash(npx tsx src/cli.ts enrich:*)
---

Rode `npx tsx src/cli.ts inbox --json` para ver os itens ainda nao processados.

Para cada item (ou apenas os que o usuario indicar em "$ARGUMENTS", se houver),
decida tipo, area, projeto, tags, prioridade, impacto, esforco, resumo e
proxima acao, seguindo o vocabulario de `src/types.ts`. Salve cada um com:

```
npx tsx src/cli.ts enrich <id> --json '{"type":"...","area":"...","project":"...","tags":["..."],"priority":"...","impact":"...","effort":"...","summary":"...","nextAction":"..."}'
```

Ao final, liste em uma linha por item o que foi definido (id, tipo, prioridade).
Esta e a alternativa gratuita ao `inbox process` (que usa a API Anthropic em
lote e so faz sentido fora de uma sessao interativa do Claude Code).
