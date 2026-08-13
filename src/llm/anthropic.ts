import type { LLMProvider, CompletionOptions, CompletionResult } from "./provider.js";

const DEFAULT_MODEL = "claude-haiku-4-5-20251001";

export class AnthropicProvider implements LLMProvider {
  readonly name = "anthropic";
  private apiKey: string | undefined;
  private model: string;

  constructor() {
    this.apiKey = process.env.ANTHROPIC_API_KEY;
    this.model = process.env.ANTHROPIC_MODEL ?? DEFAULT_MODEL;
  }

  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }

  async complete(prompt: string, opts?: CompletionOptions): Promise<CompletionResult> {
    if (!this.apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY nao configurada. Defina a variavel de ambiente (veja .env.example) " +
          "ou use os comandos dentro de uma sessao do Claude Code, onde a classificacao pode " +
          "ser feita pela propria conversa (sem custo extra de API).",
      );
    }
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: this.apiKey });
    const response = await client.messages.create({
      model: this.model,
      max_tokens: opts?.maxTokens ?? 1024,
      system: opts?.system,
      messages: [{ role: "user", content: prompt }],
    });
    const text = response.content
      .filter((block): block is { type: "text"; text: string } => block.type === "text")
      .map((block) => block.text)
      .join("\n");
    return {
      text,
      tokensIn: response.usage?.input_tokens,
      tokensOut: response.usage?.output_tokens,
      model: this.model,
    };
  }
}
