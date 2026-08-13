import fs from "node:fs";
import { LOG_DIR, ACTIONS_LOG, USAGE_LOG } from "./paths.js";

function appendLine(file: string, obj: unknown): void {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  fs.appendFileSync(file, JSON.stringify(obj) + "\n", "utf8");
}

export function logAction(command: string, args: string[], summary: string): void {
  appendLine(ACTIONS_LOG, {
    ts: new Date().toISOString(),
    command,
    args,
    summary,
  });
}

export interface UsageLogEntry {
  ts: string;
  operation: string;
  provider: string;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  latencyMs?: number;
}

export function logUsage(entry: Omit<UsageLogEntry, "ts">): void {
  appendLine(USAGE_LOG, { ts: new Date().toISOString(), ...entry });
}

export function readUsageLog(): UsageLogEntry[] {
  if (!fs.existsSync(USAGE_LOG)) return [];
  const raw = fs.readFileSync(USAGE_LOG, "utf8").trim();
  if (raw === "") return [];
  const lines = raw.split("\n");
  const entries: UsageLogEntry[] = [];
  for (const line of lines) {
    try {
      entries.push(JSON.parse(line));
    } catch {
      // ignora linhas corrompidas isoladas em vez de falhar o log inteiro
    }
  }
  return entries;
}
