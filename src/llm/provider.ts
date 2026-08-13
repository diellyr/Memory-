export interface CompletionResult {
  text: string;
  tokensIn?: number;
  tokensOut?: number;
  model?: string;
}

export interface CompletionOptions {
  system?: string;
  maxTokens?: number;
}

/**
 * Abstracao minima sobre provedores de LLM. A V1 implementa apenas o provider
 * Anthropic (adequado ao ambiente do Claude Code), mas qualquer novo provider
 * so precisa implementar esta interface para ser plugado em src/llm/index.ts.
 */
export interface LLMProvider {
  readonly name: string;
  isAvailable(): boolean;
  complete(prompt: string, opts?: CompletionOptions): Promise<CompletionResult>;
}
