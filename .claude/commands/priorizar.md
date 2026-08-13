---
description: Analisa itens abertos e sugere prioridades (matriz impacto x esforco)
allowed-tools: Bash(npx tsx src/cli.ts priorizar:*)
---

Rode:

```
npx tsx src/cli.ts priorizar
```

A matriz (Quick Win / Projeto estrategico / Fazer quando houver tempo /
Questionar ou eliminar) e calculada localmente, sem IA. Mostre a saida ao
usuario. Se houver muitos itens em "Sem classificacao", avise que rodar
`/inbox` (para classificar pendentes) melhora a qualidade da priorizacao.
Nao reordene os itens por conta propria — a ordenacao dentro de cada quadrante
ja e deterministica.
