---
description: Captura algo no inbox imediatamente (rapido, sem analise de IA)
allowed-tools: Bash(npx tsx src/cli.ts add:*)
---

Capture o seguinte texto imediatamente, sem enrolacao:

"$ARGUMENTS"

Rode exatamente:

```
npx tsx src/cli.ts add "$ARGUMENTS"
```

Mostre a saida do comando ao usuario tal como veio (ja inclui tipo, prioridade,
ID e aviso de possivel duplicidade quando houver). Nao adicione analise extra —
a captura deve ser instantanea. Se houver duplicidade sinalizada, pergunte ao
usuario se quer relacionar, mesclar ou manter separado, mas so depois de ja
ter confirmado a captura.
