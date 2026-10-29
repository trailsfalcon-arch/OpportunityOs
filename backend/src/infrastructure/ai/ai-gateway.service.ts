import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
  responseFormat?: 'text' | 'json';
  /** Per-call provider overrides (e.g. a user's saved AI provider config). */
  apiKey?: string;
  baseUrl?: string;
}

export interface EmbeddingResult {
  embedding: number[];
  tokenUsage: number;
}

@Injectable()
export class AiGatewayService {
  private readonly logger = new Logger(AiGatewayService.name);
  private readonly client: OpenAI;
  private readonly defaultModel: string;
  private readonly embeddingModel: string;

  constructor(private readonly config: ConfigService) {
    // Talk directly to any OpenAI-compatible endpoint (OpenAI, OpenRouter,
    // Groq, Ollama, or a self-hosted LiteLLM). baseURL is optional — when
    // unset the SDK targets the official OpenAI API.
    const baseURL = config.get<string>('ai.baseUrl');
    this.client = new OpenAI({
      apiKey: config.get<string>('ai.apiKey') || 'not-set',
      ...(baseURL ? { baseURL } : {}),
    });
    this.defaultModel = config.get<string>('ai.defaultModel', 'gpt-4o-mini');
    this.embeddingModel = config.get<string>('ai.embeddingModel', 'text-embedding-3-small');
  }

  /** Use a per-call client when provider overrides are supplied, else the default. */
  private clientFor(options: CompletionOptions): OpenAI {
    if (options.apiKey || options.baseUrl) {
      return new OpenAI({
        apiKey: options.apiKey || 'not-set',
        ...(options.baseUrl ? { baseURL: options.baseUrl } : {}),
      });
    }
    return this.client;
  }

  async complete(
    messages: ChatMessage[],
    options: CompletionOptions = {},
  ): Promise<{ content: string; usage: { promptTokens: number; completionTokens: number; totalTokens: number } }> {
    const {
      model = this.defaultModel,
      maxTokens = 4096,
      temperature = 0.7,
      responseFormat,
    } = options;

    const response = await this.clientFor(options).chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
      ...(responseFormat === 'json' ? { response_format: { type: 'json_object' } } : {}),
    });

    const choice = response.choices[0];
    return {
      content: choice.message.content ?? '',
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }

  async *streamComplete(
    messages: ChatMessage[],
    options: CompletionOptions = {},
  ): AsyncGenerator<string> {
    const { model = this.defaultModel, maxTokens = 4096, temperature = 0.7 } = options;

    const stream = await this.client.chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) yield content;
    }
  }

  async embed(text: string): Promise<EmbeddingResult> {
    const response = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: text,
    });

    return {
      embedding: response.data[0].embedding,
      tokenUsage: response.usage.total_tokens,
    };
  }

  async embedBatch(texts: string[]): Promise<EmbeddingResult[]> {
    const response = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: texts,
    });

    return response.data.map((d, i) => ({
      embedding: d.embedding,
      tokenUsage: Math.floor(response.usage.total_tokens / texts.length),
    }));
  }
}
