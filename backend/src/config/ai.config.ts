import { registerAs } from '@nestjs/config';

/**
 * No-Docker AI config.
 *
 * Talks directly to any OpenAI-compatible endpoint via the OpenAI SDK — no
 * LiteLLM proxy required. Point it at:
 *   - OpenAI      → leave AI_BASE_URL unset, set OPENAI_API_KEY
 *   - OpenRouter  → AI_BASE_URL=https://openrouter.ai/api/v1
 *   - Groq        → AI_BASE_URL=https://api.groq.com/openai/v1
 *   - Ollama      → AI_BASE_URL=http://localhost:11434/v1  (local, free)
 *   - LiteLLM     → AI_BASE_URL=http://localhost:4000/v1   (if you later run it)
 */
export default registerAs('ai', () => ({
  apiKey: process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY ?? '',
  // Optional. When unset, the OpenAI SDK uses the official OpenAI endpoint.
  baseUrl: process.env.AI_BASE_URL ?? undefined,
  defaultModel: process.env.AI_DEFAULT_MODEL ?? 'gpt-4o-mini',
  embeddingModel: process.env.AI_EMBEDDING_MODEL ?? 'text-embedding-3-small',
  maxTokens: parseInt(process.env.AI_MAX_TOKENS ?? '4096', 10),
}));
