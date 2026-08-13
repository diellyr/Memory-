import type { ParsedArgs } from "../args.js";
import { archiveItem, getItem, setStatus, updateItem, relateItems, mergeItems } from "../store.js";
import { formatItemDetail } from "../format.js";
import { logAction } from "../logger.js";
import { ITEM_STATUSES, type ItemStatus } from "../types.js";

function parseId(value: string | undefined, usage: string): number {
  const id = Number(value);
  if (!value || Number.isNaN(id)) throw new Error(usage);
  return id;
}

export function cmdShow(args: ParsedArgs): string {
  const id = parseId(args.positional[0], "Uso: inbox show <id>");
  const item = getItem(id);
  if (!item) throw new Error(`Item #${id} nao encontrado.`);
  return formatItemDetail(item);
}

export function cmdArquivar(args: ParsedArgs): string {
  const id = parseId(args.positional[0], "Uso: inbox arquivar <id>");
  const item = archiveItem(id);
  logAction("arquivar", args.positional, `Item #${id} arquivado`);
  return `Item #${item.id} arquivado.`;
}

export function cmdDone(args: ParsedArgs): string {
  const id = parseId(args.positional[0], "Uso: inbox done <id>");
  const item = setStatus(id, "concluido");
  logAction("done", args.positional, `Item #${id} concluido`);
  return `Item #${item.id} marcado como concluido.`;
}

export function cmdNext(args: ParsedArgs): string {
  const id = parseId(args.positional[0], 'Uso: inbox next <id> "proxima acao"');
  const nextAction = args.positional.slice(1).join(" ").trim();
  if (!nextAction) throw new Error('Uso: inbox next <id> "proxima acao"');
  const item = updateItem(id, { nextAction });
  logAction("next", args.positional, `Item #${id} recebeu proxima acao`);
  return `Proxima acao definida para #${item.id}: ${item.nextAction}`;
}

export function cmdMover(args: ParsedArgs): string {
  const id = parseId(args.positional[0], `Uso: inbox mover <id> <status>. Status validos: ${ITEM_STATUSES.join(", ")}`);
  const status = args.positional[1] as ItemStatus | undefined;
  if (!status || !(ITEM_STATUSES as readonly string[]).includes(status)) {
    throw new Error(`Status invalido. Use um de: ${ITEM_STATUSES.join(", ")}`);
  }
  const item = setStatus(id, status);
  logAction("mover", args.positional, `Item #${id} movido para ${status}`);
  return `Item #${item.id} agora esta com status "${item.status}".`;
}

export function cmdRelacionar(args: ParsedArgs): string {
  const id1 = parseId(args.positional[0], "Uso: inbox relacionar <id1> <id2>");
  const id2 = parseId(args.positional[1], "Uso: inbox relacionar <id1> <id2>");
  relateItems(id1, id2);
  logAction("relacionar", args.positional, `Itens #${id1} e #${id2} relacionados`);
  return `Itens #${id1} e #${id2} relacionados.`;
}

export function cmdMesclar(args: ParsedArgs): string {
  const source = parseId(args.positional[0], "Uso: inbox mesclar <id_origem> <id_destino>");
  const target = parseId(args.positional[1], "Uso: inbox mesclar <id_origem> <id_destino>");
  const merged = mergeItems(source, target);
  logAction("mesclar", args.positional, `Item #${source} mesclado em #${target}`);
  return `Item #${source} mesclado em #${merged.id}. #${source} foi arquivado.`;
}
