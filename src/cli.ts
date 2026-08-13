#!/usr/bin/env node
import { parseArgs } from "./args.js";
import { cmdAdd, cmdProcess, cmdEnrich } from "./commands/capture.js";
import { cmdInbox, cmdHoje, cmdTarefas, cmdIdeias, cmdProjetos, cmdEstudos, cmdPendencias, cmdBuscar } from "./commands/lists.js";
import { cmdPriorizar, cmdRevisao } from "./commands/analysis.js";
import { cmdStatus, cmdCusto } from "./commands/status.js";
import { cmdShow, cmdArquivar, cmdDone, cmdNext, cmdMover, cmdRelacionar, cmdMesclar } from "./commands/mutate.js";

const HELP = `Personal Inbox AI - captura, organizacao e priorizacao pessoal

Uso: inbox <comando> [argumentos] [--flags]

Captura:
  add <texto>              Captura algo imediatamente (deterministico, sem IA)
  process [--limit=N]      Classifica em lote itens pendentes usando IA (requer ANTHROPIC_API_KEY)
  enrich <id> --json '{}'  Salva classificacao (usado pela sessao do Claude Code)

Listas:
  inbox                    Itens ainda nao processados
  hoje                     O que merece atencao hoje
  tarefas / ideias / projetos / estudos
  pendencias               Itens em aberto sem proxima acao
  buscar <termo>           Busca local (sem IA)

Analise:
  priorizar                 Matriz impacto x esforco (deterministico)
  revisao [--ai]             Diagnostico e recomendacoes (--ai adiciona insight via LLM)

Painel:
  status                    Dashboard geral
  custo                     Uso de IA (tokens, chamadas)

Gerenciar item:
  show <id>                 Detalhe completo
  done <id>                 Marca como concluido
  next <id> <texto>         Define proxima acao
  mover <id> <status>       Muda status
  relacionar <id1> <id2>    Relaciona dois itens
  mesclar <origem> <dest>   Mescla um item em outro (origem e arquivado)
  arquivar <id>             Arquiva

Flags globais: --json (saida em JSON, quando suportado)
`;

async function main(): Promise<void> {
  const [, , command, ...rest] = process.argv;
  const args = parseArgs(rest);

  if (!command || command === "help" || command === "--help" || command === "-h") {
    console.log(HELP);
    return;
  }

  try {
    let output: string;
    switch (command) {
      case "add":
        output = cmdAdd(args);
        break;
      case "process":
        output = await cmdProcess(args);
        break;
      case "enrich":
        output = cmdEnrich(args);
        break;
      case "inbox":
        output = cmdInbox(args);
        break;
      case "hoje":
        output = cmdHoje(args);
        break;
      case "tarefas":
        output = cmdTarefas(args);
        break;
      case "ideias":
        output = cmdIdeias(args);
        break;
      case "projetos":
        output = cmdProjetos(args);
        break;
      case "estudos":
        output = cmdEstudos(args);
        break;
      case "pendencias":
        output = cmdPendencias(args);
        break;
      case "buscar":
        output = cmdBuscar(args);
        break;
      case "priorizar":
        output = cmdPriorizar(args);
        break;
      case "revisao":
        output = await cmdRevisao(args);
        break;
      case "status":
        output = cmdStatus(args);
        break;
      case "custo":
        output = cmdCusto(args);
        break;
      case "show":
        output = cmdShow(args);
        break;
      case "arquivar":
        output = cmdArquivar(args);
        break;
      case "done":
        output = cmdDone(args);
        break;
      case "next":
        output = cmdNext(args);
        break;
      case "mover":
        output = cmdMover(args);
        break;
      case "relacionar":
        output = cmdRelacionar(args);
        break;
      case "mesclar":
        output = cmdMesclar(args);
        break;
      default:
        console.error(`Comando desconhecido: ${command}\n`);
        console.log(HELP);
        process.exitCode = 1;
        return;
    }
    console.log(output);
  } catch (err) {
    console.error(`Erro: ${(err as Error).message}`);
    process.exitCode = 1;
  }
}

main();
