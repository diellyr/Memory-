import type { Item } from "./types.js";
import { tokenize } from "./dedupe.js";

export interface SearchResult {
  item: Item;
  score: number;
}

function searchableText(item: Item): string {
  return [item.title, item.content, item.summary ?? "", item.tags.join(" "), item.area ?? "", item.project ?? ""]
    .join(" ")
    .toLowerCase();
}

export function searchItems(items: Item[], query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (q === "") return [];
  const queryTokens = tokenize(query);
  const results: SearchResult[] = [];
  for (const item of items) {
    const text = searchableText(item);
    let score = 0;
    if (text.includes(q)) score += 5;
    const itemTokens = tokenize(text);
    for (const tok of queryTokens) {
      if (itemTokens.has(tok)) score += 1;
    }
    if (score > 0) results.push({ item, score });
  }
  return results.sort((a, b) => b.score - a.score);
}
