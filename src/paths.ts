import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function resolveDir(envVar: string, fallback: string): string {
  const override = process.env[envVar];
  return override ? path.resolve(override) : path.join(ROOT, fallback);
}

export const DATA_DIR = resolveDir("INBOX_DATA_DIR", "data");
export const LOG_DIR = resolveDir("INBOX_LOG_DIR", "logs");
export const CONFIG_DIR = resolveDir("INBOX_CONFIG_DIR", "config");

export const ITEMS_FILE = path.join(DATA_DIR, "items.json");
export const INSIGHTS_FILE = path.join(DATA_DIR, "insights.json");
export const PREFERENCES_FILE = path.join(CONFIG_DIR, "preferences.json");
export const ACTIONS_LOG = path.join(LOG_DIR, "actions.log.jsonl");
export const USAGE_LOG = path.join(LOG_DIR, "ai-usage.log.jsonl");
