import type { Item } from "./types.js";
import { getPreferences } from "./config.js";

const STOPWORDS = new Set([
  "a","o","as","os","um","uma","uns","umas","de","do","da","dos","das","em","no","na",
  "nos","nas","para","por","com","sem","que","e","ou","ao","aos","se","sua","seu","suas",
  "seus","este","esta","isso","aquilo","como","quando","onde","qual","quais","the","of",
  "to","for","and","or","is","are",
]);

export function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return new Set(words);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const tok of a) if (b.has(tok)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCandidate {
  item: Item;
  score: number;
}

const DEFAULT_THRESHOLD = () => getPreferences().duplicateThreshold;

function itemTokens(item: Item): Set<string> {
  return tokenize([item.title, item.content, ...item.tags].join(" "));
}

export function findDuplicates(
  content: string,
  existing: Item[],
  threshold = DEFAULT_THRESHOLD(),
): DuplicateCandidate[] {
  const target = tokenize(content);
  if (target.size === 0) return [];
  const candidates: DuplicateCandidate[] = [];
  for (const item of existing) {
    if (item.status === "arquivado" || item.status === "descartado") continue;
    const score = jaccardSimilarity(target, itemTokens(item));
    if (score >= threshold) candidates.push({ item, score });
  }
  return candidates.sort((a, b) => b.score - a.score);
}

export function findAllDuplicateClusters(
  items: Item[],
  threshold = DEFAULT_THRESHOLD(),
): { items: Item[]; score: number }[] {
  const active = items.filter((it) => it.status !== "arquivado" && it.status !== "descartado");
  const clusters: { items: Item[]; score: number }[] = [];
  const paired = new Set<string>();
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      const key = `${a.id}-${b.id}`;
      if (paired.has(key)) continue;
      const score = jaccardSimilarity(itemTokens(a), itemTokens(b));
      if (score >= threshold) {
        paired.add(key);
        clusters.push({ items: [a, b], score });
      }
    }
  }
  return clusters.sort((x, y) => y.score - x.score);
}
