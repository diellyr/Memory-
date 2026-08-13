import fs from "node:fs";
import { PREFERENCES_FILE } from "./paths.js";

export interface Preferences {
  staleProjectDays: number;
  duplicateThreshold: number;
  defaultAreas: string[];
  todayListLimit: number;
}

const DEFAULTS: Preferences = {
  staleProjectDays: 14,
  duplicateThreshold: 0.3,
  defaultAreas: [],
  todayListLimit: 15,
};

let cached: Preferences | undefined;

export function getPreferences(): Preferences {
  if (cached) return cached;
  let result: Preferences = DEFAULTS;
  if (fs.existsSync(PREFERENCES_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(PREFERENCES_FILE, "utf8"));
      result = { ...DEFAULTS, ...raw };
    } catch {
      result = DEFAULTS;
    }
  }
  cached = result;
  return cached;
}
