# Personal Inbox AI

Agente pessoal de captura, organizacao e priorizacao. V1: captura rapida,
armazenamento estruturado local e uma base limpa para organizacao e
inteligencia (V2/V3).

> "Capturar tudo nao significa fazer tudo." O sistema existe para transformar
> informacao em decisao: **fazer, adiar, delegar, agrupar, transformar em
> projeto ou eliminar** — nao apenas para acumular registros.

## 1. Objetivo

Durante o dia surgem ideias, tarefas, pesquisas e pendencias que normalmente
ficam espalhadas ou sao esquecidas. O Personal Inbox AI resolve isso com:

- captura imediata, em uma linha, sem depender de uma analise de IA;
- estrutura de dados persistente (nao e um chat descartavel);
- classificacao, deteccao de duplicidade, priorizacao e revisao estrategica
  feitas por codigo local sempre que possivel, e por IA apenas quando ha
  ganho real (interpretar texto livre, resumir, achar relacoes semanticas).

Nao e um chatbot: a IA e uma camada de inteligencia sobre os dados, os dados
sao o sistema.

## 2. Arquitetura

```
src/
  types.ts          Modelo de dados (Item, enums)
  store.ts           CRUD + persistencia atomica em JSON
  paths.ts            Resolucao de caminhos (data/logs/config), com overrides via env
  config.ts            Leitura de config/preferences.json
  classify.ts          Heuristica local (sem IA) para captura rapida
  dedupe.ts            Similaridade local (Jaccard) para deteccao de duplicidade
  priority.ts          Matriz impacto x esforco + score de ordenacao (deterministico)
  search.ts             Busca local por texto/tags
  review.ts              Estatisticas e diagnostico deterministico para /revisao
  format.ts               Formatacao de saida para terminal (mobile-friendly)
  logger.ts                Logs de acao e de uso de IA (JSONL, sem segredos)
  llm/
    provider.ts             Interface LLMProvider (abstracao de modelo)
    anthropic.ts             Implementacao Anthropic (unica por enquanto)
    index.ts                  Factory getProvider()
  commands/                    Um handler por grupo de comandos da CLI
  cli.ts                         Entrypoint: parse de args + dispatch

.claude/commands/    Slash commands do Claude Code (/add, /inbox, /revisao...) —
                       wrappers finos sobre a CLI, pensados para uso pelo celular
                       dentro de uma sessao do Claude Code.

data/      items.json (unico arquivo com todos os itens; filtrar em memoria e
            suficiente para uso pessoal e simplifica buscas cruzadas entre tipos)
config/    preferences.json (limiar de duplicidade, dias para projeto "parado", etc.)
logs/      actions.log.jsonl (auditoria) e ai-usage.log.jsonl (tokens/latencia)
tests/     node:test cobrindo store, dedupe, priority, search e a CLI ponta a ponta
```

### Decisoes e por que

- **JSON, nao SQLite.** Para o volume de uso pessoal (centenas a poucos
  milhares de itens), um array em JSON e simples, diffavel, editavel a mao em
  emergencia e nao exige dependencia nativa (importante para rodar em
  ambientes moveis/cloud efemeros). Se o volume crescer muito ou for
  necessario indexar/consultar de formas mais ricas, a troca para SQLite fica
  isolada em `store.ts` — o resto do sistema so conhece a interface de CRUD.
- **Um arquivo (`items.json`), nao um arquivo por tipo.** A estrutura sugerida
  originalmente (inbox.json, tasks.json, ideas.json...) obrigaria a
  ficar sincronizando movimentacoes entre arquivos toda vez que o `status` ou
  `type` de um item mudasse, e dificultaria buscas/relacionamentos entre
  tipos (ex.: "essa ideia virou projeto"). Um unico array com um campo
  `status` (incluindo `arquivado`) e filtros em memoria resolvem isso sem
  complexidade extra — o volume de dados pessoal cabe tranquilamente em
  memoria.
- **IA = Claude Code por padrao, API Anthropic como opcao.** Rodando dentro de
  uma sessao do Claude Code, a propria conversa faz a classificacao/analise
  (comando `enrich` so grava o resultado) — custo zero de API extra. Para uso
  automatizado/headless (ex.: `inbox process` rodado por um cron), existe a
  abstracao `LLMProvider` com implementacao Anthropic, plugavel para outros
  provedores no futuro sem mudar o resto do sistema.

## 3. Instalacao

Requisitos: Node.js >= 20.

```bash
git clone <repo>
cd Memory-
npm install
cp .env.example .env   # opcional, so necessario para `inbox process`
```

## 4. Configuracao

Edite `.env` (nunca commitado — veja `.gitignore`):

- `ANTHROPIC_API_KEY` — opcional. So necessaria para `inbox process` (lote via
  API). Uso interativo dentro do Claude Code funciona sem ela.
- `ANTHROPIC_MODEL` — opcional, padrao `claude-haiku-4-5-20251001` (rapido e
  barato, adequado para classificacao).
- `INBOX_DATA_DIR` / `INBOX_LOG_DIR` / `INBOX_CONFIG_DIR` — opcionais, uteis
  para testes ou para separar ambientes.

Preferencias de comportamento ficam em `config/preferences.json`
(`staleProjectDays`, `duplicateThreshold`, `todayListLimit`).

## 5. Execucao

```bash
npm run inbox -- add "estudar MCP"
npm run inbox -- status
```

Ou direto com `tsx` (mais curto no dia a dia):

```bash
npx tsx src/cli.ts add "estudar MCP"
npx tsx src/cli.ts status
```

Dica: crie um alias no seu shell (`alias inbox='npx tsx /caminho/para/Memory-/src/cli.ts'`)
para digitar so `inbox add "..."`.

## 6. Comandos

| Comando | O que faz | Usa IA? |
|---|---|---|
| `add <texto>` | Captura imediatamente | Nao (heuristica local de tipo) |
| `process [--limit=N]` | Classifica em lote itens pendentes | Sim (API, 1 chamada para varios itens) |
| `enrich <id> --json '{}'` | Salva classificacao (usado pelo Claude Code) | Nao (so grava) |
| `inbox` | Itens ainda nao processados | Nao |
| `hoje` | O que merece atencao hoje | Nao |
| `tarefas` / `ideias` / `projetos` / `estudos` | Listas por tipo | Nao |
| `pendencias` | Itens em aberto sem proxima acao | Nao |
| `buscar <termo>` | Busca local por texto/tags | Nao |
| `priorizar` | Matriz impacto x esforco | Nao |
| `revisao [--ai]` | Diagnostico + recomendacoes; `--ai` acrescenta insight via LLM | Deterministico, IA opcional |
| `status` | Dashboard geral | Nao |
| `custo` | Uso de IA (tokens, chamadas) | Nao (le logs) |
| `show <id>` | Detalhe completo de um item | Nao |
| `done <id>` | Marca como concluido | Nao |
| `next <id> <texto>` | Define proxima acao | Nao |
| `mover <id> <status>` | Muda status (`novo`, `em_andamento`, `adiado`, `delegado`, `concluido`, `arquivado`, `descartado`) | Nao |
| `relacionar <id1> <id2>` | Relaciona dois itens | Nao |
| `mesclar <origem> <destino>` | Mescla um item em outro (origem e arquivada) | Nao |
| `arquivar <id>` | Arquiva | Nao |

Todos os comandos aceitam `--json` para saida legivel por maquina, quando
suportado. `add` aceita `--tipo`, `--area`, `--projeto`, `--prioridade`,
`--tags=a,b,c`, `--prazo=YYYY-MM-DD`.

Dentro de uma sessao do Claude Code, os mesmos fluxos existem como slash
commands (`/add`, `/inbox`, `/priorizar`, `/revisao`, `/status`, `/custo`,
etc. — veja `.claude/commands/`), pensados para digitacao minima pelo
celular.

### Exemplos

```bash
inbox add "ideia: automatizar identificacao de tickets Jira ja resolvidos no Wiz" --area=Trabalho
inbox add "verificar certificacao AWS" --prioridade=alta --prazo=2026-09-01
inbox next 2 "Investigar APIs do Wiz e Jira"
inbox priorizar
inbox revisao
```

## 7. Armazenamento

Um unico arquivo `data/items.json` (array de itens). Cada item tem: id,
conteudo original, titulo, resumo, tipo, area, projeto, tags, prioridade,
impacto, esforco, status, proxima acao, datas de criacao/atualizacao, prazo,
origem, relacionamentos (`relatedIds`) e uma flag `aiProcessed`. Escrita e
sempre atomica (grava em arquivo temporario e renomeia).

`data/`, `logs/*.jsonl` e `.env` estao no `.gitignore` — dados pessoais nunca
sao commitados. `config/preferences.json` e versionado (sao apenas
parametros de comportamento, nao dados pessoais).

## 8. Integracao com IA

Abstracao `LLMProvider` (`src/llm/provider.ts`) — hoje so ha implementacao
Anthropic, mas qualquer novo provedor so precisa implementar `complete()`.
Dois caminhos:

1. **Dentro do Claude Code** (uso principal, pelo celular): a propria sessao
   raciocina sobre o item e grava o resultado com `enrich`. Sem chamada de API
   extra, sem custo alem da propria sessao.
2. **`inbox process`** (uso headless/automatizado, ex. cron): chamada real a
   API Anthropic, classificando varios itens pendentes em uma unica chamada
   para economizar tokens. Requer `ANTHROPIC_API_KEY`.

Operacoes deterministicas (listar, filtrar, ordenar, contar, arquivar,
detectar duplicidade por similaridade textual, matriz de priorizacao) **nunca**
chamam LLM. So chamam IA operacoes onde ha ganho real: classificacao de texto
livre em lote, e o insight qualitativo opcional de `/revisao --ai`.

## 9. Seguranca

- Nenhuma API key no codigo — sempre via variavel de ambiente (`.env`,
  ignorado pelo git; `.env.example` documenta as chaves esperadas).
- `data/` e `logs/*.jsonl` (conteudo pessoal) nunca sao commitados.
- Logs (`logs/actions.log.jsonl`, `logs/ai-usage.log.jsonl`) nunca gravam
  segredos — so metadados de operacao (comando, timestamp, contagens, tokens).
- Chamadas a IA enviam apenas o texto do(s) item(ns) sendo processado(s) ou,
  no caso de `/revisao --ai`, apenas estatisticas agregadas — nunca o dump
  completo da base.

## 10. Custos / tokens

`inbox custo` (ou `/custo`) mostra chamadas e tokens de entrada/saida do dia
e dos ultimos 7 dias, e o percentual de uso por operacao, lidos de
`logs/ai-usage.log.jsonl`. Nenhum valor monetario e estimado — a API nao
fornece isso de forma confiavel, entao o sistema nao inventa numeros.

Custo real de operacao tende a ficar proximo de zero: o fluxo principal
(captura + classificacao dentro do Claude Code) nao gera chamadas de API
separadas; `inbox process` usa um modelo rapido/barato por padrao e agrupa
varios itens por chamada.

## 11. Testes

```bash
npm test         # node:test — store, dedupe, priority, search, CLI ponta a ponta
npm run typecheck
```

Cobrem: criacao, leitura, atualizacao, arquivamento, merge/relacionamento,
persistencia em disco, busca, filtros, priorizacao deterministica e
tratamento de dados invalidos/corrompidos no arquivo de dados.

## 12. Acesso pelo celular

O uso principal e via terminal remoto — sem interface grafica, sem navegador:

- **Claude Code no celular** (recomendado): abra este repositorio numa sessao
  do Claude Code (app/web) e use os slash commands (`/add`, `/inbox`,
  `/hoje`, `/revisao`, ...). E o fluxo mais rapido para capturar em movimento.
- **SSH puro**: conecte via um cliente SSH no celular (Termux+ssh, Blink
  Shell, Terminus, etc.) a qualquer maquina/VM onde o repo esteja clonado e
  rode `inbox add "..."` diretamente. Funciona em qualquer ambiente com
  Node.js, sem dependencia de GUI.
- **Termux (Android)**: da para rodar o projeto localmente no proprio
  aparelho (`pkg install nodejs`, depois `npm install` e `npx tsx src/cli.ts ...`).

Todas as saidas foram desenhadas para telas pequenas: linhas curtas, sem
tabelas largas, sem cores dependentes de terminal completo.

## 13. Roadmap

- **V1 — Captura (este repositorio).** Captura rapida, armazenamento local,
  classificacao heuristica, deteccao de duplicidade local, priorizacao
  deterministica, revisao com diagnostico baseado em dados, dashboard,
  controle de uso de IA.
- **V2 — Organizacao.** Classificacao mais rica, relacionamentos mais
  estruturados entre itens, filtros avancados.
- **V3 — Inteligencia.** Priorizacao e revisao mais sofisticadas, deteccao de
  padroes mais profunda.
- **V4 — Memoria.** Historico de decisoes, insights persistentes ao longo do
  tempo.
- **V5 — Integracoes.** Jira, Wiz, Confluence, calendario, Gmail, Teams,
  GitHub, Supabase, notificacoes, automacoes agendadas.
- **V6 — Personal OS.** Orquestrador com agentes especializados (Trabalho,
  Estudos, Seguranca, Carreira, Projetos, Ideias).

V1 implementa apenas o necessario para captura + organizacao/inteligencia
basica funcionarem de ponta a ponta. V4-V6 sao intencionalmente adiadas.

## Limitacoes atuais (V1)

- Sem interface web/mobile nativa — apenas CLI/terminal e slash commands do
  Claude Code.
- Deteccao de duplicidade e relacionamentos usam similaridade textual local
  (Jaccard sobre palavras), nao embeddings semanticos — pode nao pegar
  duplicidades com vocabulario muito diferente.
- `inbox process` (lote via API) exige `ANTHROPIC_API_KEY`; sem ela, so o
  fluxo interativo dentro do Claude Code enriquece itens com IA.
- Sem integracao com sistemas externos (Jira, calendario, etc.) — fora de
  escopo da V1 por design.
