---
description: Mostra itens ainda nao processados pela IA
allowed-tools: Bash(npx tsx src/cli.ts inbox:*), Bash(npx tsx src/cli.ts enrich:*)
---

Rode:

```
npx tsx src/cli.ts inbox
```

Mostre a lista tal como veio. Se houver itens marcados com `*` (nao
processados), pergunte ao usuario se ele quer que voce classifique agora.
Se ele confirmar, para cada item: leia o conteudo, decida tipo, area, tags,
prioridade, impacto, esforco e proxima acao usando o mesmo vocabulario de
`src/types.ts` (tipos: tarefa, ideia, projeto, estudo, pesquisa, lembrete,
decisao, nota; prioridade: alta/media/baixa; impacto/esforco: alto/medio/baixo),
e salve com:

```
npx tsx src/cli.ts enrich <id> --json '{"type":"...","area":"...","tags":["..."],"priority":"...","impact":"...","effort":"...","summary":"...","nextAction":"..."}'
```

Isso nao usa a API (roda dentro desta conversa, sem custo extra). So classifique
os itens que o usuario pediu — nao processe o inbox inteiro sem confirmacao.
