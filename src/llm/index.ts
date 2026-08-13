import type { LLMProvider } from "./provider.js";
import { AnthropicProvider } from "./anthropic.js";

let cached: LLMProvider | undefined;

export function getProvider(): LLMProvider {
  if (!cached) cached = new AnthropicProvider();
  return cached;
}

export type { LLMProvider, CompletionResult, CompletionOptions } from "./provider.js";
