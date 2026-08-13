export const ITEM_TYPES = [
  "tarefa",
  "ideia",
  "projeto",
  "estudo",
  "pesquisa",
  "lembrete",
  "decisao",
  "nota",
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const ITEM_STATUSES = [
  "novo",
  "em_andamento",
  "adiado",
  "delegado",
  "concluido",
  "arquivado",
  "descartado",
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const LEVELS = ["alto", "medio", "baixo"] as const;
export type Level = (typeof LEVELS)[number];

export const PRIORITIES = ["alta", "media", "baixa"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Source = "cli" | "claude-code" | "api";

export interface Item {
  id: number;
  content: string;
  title: string;
  summary?: string;
  type: ItemType;
  area?: string;
  project?: string;
  tags: string[];
  priority?: Priority;
  impact?: Level;
  effort?: Level;
  status: ItemStatus;
  nextAction?: string;
  createdAt: string;
  updatedAt: string;
  dueDate?: string;
  origin: Source;
  relatedIds: number[];
  aiProcessed: boolean;
}

export type NewItemInput = Partial<
  Pick<
    Item,
    | "title"
    | "summary"
    | "type"
    | "area"
    | "project"
    | "tags"
    | "priority"
    | "impact"
    | "effort"
    | "nextAction"
    | "dueDate"
    | "origin"
  >
> & { content: string };
