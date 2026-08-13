---
description: Analise estrategica do historico (diagnostico + recomendacoes)
allowed-tools: Bash(npx tsx src/cli.ts revisao:*)
---

Rode:

```
npx tsx src/cli.ts revisao
```

Isso ja gera um diagnostico e recomendacoes deterministicos, baseados nos
dados reais (contagens, itens sem proxima acao, projetos parados, pares
duplicados). Mostre essa saida ao usuario primeiro, na integra.

Depois, usando SOMENTE os numeros e itens que apareceram nessa saida (nunca
invente dados que nao estao ali), acrescente no maximo 3 frases de leitura
qualitativa — por exemplo, se dois projetos citados parecem competir pelo
mesmo tempo, ou se um padrao de acumulo salta aos olhos. Isso e feito por
voce mesmo, dentro desta conversa, sem chamada de API adicional. Se os dados
forem insuficientes para uma leitura adicional, nao force uma conclusao.
