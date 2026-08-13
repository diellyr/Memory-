# CLAUDE.md — Personal Inbox AI

Guia para sessoes futuras do Claude Code trabalhando neste repositorio.

## O que este projeto e

Um agente pessoal de captura/organizacao/priorizacao, nao um chatbot. A IA e
uma camada de inteligencia sobre dados estruturados persistentes — os dados
(`data/items.json`) sao a fonte de verdade, nao o historico de conversa.
Leia o README.md antes de mudar arquitetura — ele documenta as decisoes e o
porque de cada uma.

## Principios (nao negociaveis)

1. **Simplicidade antes de sofisticacao.** Antes de adicionar uma lib,
   dependencia, banco ou abstracao, pergunte: "isso resolve um problema que
   existe *agora*?". Se nao, nao adicione. Prefira 5 arquivos que funcionam a
   50 arquivos bonitos.
2. **Codigo determinístico primeiro, IA depois.** Listar, filtrar, ordenar,
   contar, salvar, arquivar, buscar, calcular a matriz de priorizacao,
   detectar duplicidade por similaridade textual — tudo isso e codigo local
   em `src/*.ts`, sem chamar LLM. So use IA (via `src/llm`) quando houver
   ganho real: interpretar texto ambiguo, resumir, achar relacao semantica
   nao-obvia, gerar insight qualitativo. Nunca troque uma operacao
   deterministica por uma chamada de LLM "porque e mais facil".
3. **Economia de tokens.** Ao usar IA, prefira processar varios itens em uma
   unica chamada (ver `cmdProcess` em `src/commands/capture.ts`) a uma
   chamada por item. Em `/revisao --ai`, mande so estatisticas agregadas para
   o modelo, nunca o dump completo da base.
4. **Nao implementar V4-V6 adiantado.** O roadmap (README.md secao 13) existe
   para deixar claro o que e intencionalmente futuro: historico/insights
   persistentes (V4), integracoes externas como Jira/Wiz/Gmail/calendario
   (V5), orquestrador multi-agente (V6). Nao adicione esses recursos so
   porque estao descritos la — espere serem pedidos explicitamente.
5. **Nao complicar o modelo de dados.** Um unico `data/items.json` (array de
   `Item`) e a fonte de verdade. Nao crie arquivos separados por tipo/status
   — filtros em memoria (`listItems(filter)`) sao suficientes na escala de
   uso pessoal. Se isso deixar de ser verdade (milhares de itens, necessidade
   de indices), a migracao para SQLite fica isolada em `src/store.ts`.

## Arquitetura (resumo — detalhes no README.md secao 2)

- `src/types.ts` — modelo de dados (`Item`, enums de tipo/status/prioridade).
- `src/store.ts` — unico modulo que le/escreve `data/items.json`. Toda
  persistencia passa por aqui (escrita atomica, validacao de itens invalidos
  ao carregar).
- `src/classify.ts`, `src/dedupe.ts`, `src/priority.ts`, `src/search.ts`,
  `src/review.ts` — logica pura, deterministica, testavel sem mock de rede.
- `src/llm/` — abstracao `LLMProvider`. So existe `AnthropicProvider` hoje;
  qualquer novo provider so precisa implementar a interface em
  `src/llm/provider.ts`.
- `src/commands/*.ts` — um handler por comando da CLI, chamado por
  `src/cli.ts`. Handlers retornam string (saida ja formatada); `cli.ts` so
  faz dispatch e print.
- `.claude/commands/*.md` — slash commands do Claude Code, pensados para uso
  pelo celular. Sao wrappers finos que rodam a CLI via Bash; quando a tarefa
  exige IA (classificar, enriquecer), instruem a propria sessao a raciocinar
  e gravar com `inbox enrich <id> --json '{...}'` — sem chamada de API
  separada. So `inbox process` (uso headless/automatizado) chama a API
  Anthropic de fato.

## Padroes de codigo

- TypeScript estrito (`tsconfig.json` com `strict: true`), modulos ESM (`.js`
  nos imports relativos, mesmo em arquivos `.ts` — exigencia do NodeNext).
- Sem framework de CLI (commander etc.) — parsing manual em `src/args.ts` e
  suficiente para o numero de comandos que temos. Se isso crescer muito,
  reavalie, mas nao adicione a dependencia preventivamente.
- Sem comentarios explicando o obvio. Comente so quando o *porque* nao e
  obvio pelo codigo (ex.: por que um regex ignora certos casos).
- Textos de saida para o usuario: em portugues, sem acentos em identificadores
  de codigo mas acentos sao ok em strings de output caso preciso (o codigo
  atual evita acentos tambem nas strings para reduzir risco de mojibake em
  terminais moveis — mantenha esse padrao).
- Todo campo novo em `Item` precisa ser opcional ou ter default, para nao
  quebrar itens ja gravados em `data/items.json` de usuarios existentes.

## Testes obrigatorios

Rode `npm test` e `npm run typecheck` antes de considerar qualquer mudanca
pronta. Ao adicionar um comando ou regra de negocio nova, adicione teste em
`tests/` (node:test — sem framework externo). Testes de CRUD/persistencia
devem isolar dados com `useTempDataDir()` (`tests/helpers.ts`) para nunca
tocar `data/items.json` real.

## Seguranca

- Nunca commitar `.env`, API keys, ou qualquer coisa em `data/`/`logs/*.jsonl`
  (ja estao no `.gitignore` — nao remova essas linhas).
- Logs (`src/logger.ts`) registram metadados de operacao, nunca conteudo de
  API keys/segredos.
- Chamadas de IA devem mandar so o contexto minimo necessario (ver principio
  3 acima), nunca a base inteira.

## O que NAO fazer sem pedido explicito

- Nao adicionar interface web/grafica (o produto e CLI + slash commands).
- Nao adicionar integracao externa (Jira, Gmail, calendario, Supabase, etc.)
  — isso e V5, fora de escopo ate ser pedido.
- Nao adicionar multiplos agentes/orquestrador — isso e V6.
- Nao trocar o storage por um banco de dados sem necessidade concreta
  demonstrada (volume, concorrencia, consultas que JSON nao resolve mais).
- Nao adicionar dependencias (frameworks CLI, ORMs, etc.) para resolver um
  problema que o codigo atual ja resolve de forma simples.
