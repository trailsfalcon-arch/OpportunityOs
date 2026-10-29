export interface AiProviderPreset {
  id: string;
  label: string;
  baseUrl: string | null; // null → OpenAI default endpoint
  defaultModel: string;
  models: string[];
  requiresKey: boolean;
  docsUrl: string;
  note?: string;
}

/**
 * All are OpenAI-compatible endpoints, so the same OpenAI SDK drives them.
 * Focused on free / generous-free-tier providers.
 */
export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'nvidia',
    label: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    defaultModel: 'meta/llama-3.1-70b-instruct',
    models: ['meta/llama-3.1-70b-instruct', 'meta/llama-3.1-8b-instruct', 'mistralai/mistral-7b-instruct-v0.3'],
    requiresKey: true,
    docsUrl: 'https://build.nvidia.com',
    note: 'Free tier — get an API key at build.nvidia.com.',
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'gemma2-9b-it'],
    requiresKey: true,
    docsUrl: 'https://console.groq.com/keys',
    note: 'Very fast, generous free tier.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'meta-llama/llama-3.1-8b-instruct:free',
    models: ['meta-llama/llama-3.1-8b-instruct:free', 'google/gemma-2-9b-it:free', 'mistralai/mistral-7b-instruct:free'],
    requiresKey: true,
    docsUrl: 'https://openrouter.ai/keys',
    note: 'Models ending in :free cost nothing.',
  },
  {
    id: 'ollama',
    label: 'Ollama (local)',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.1',
    models: ['llama3.1', 'qwen2.5', 'mistral', 'phi3'],
    requiresKey: false,
    docsUrl: 'https://ollama.com',
    note: 'Runs fully local & free. Start it with `ollama serve` and `ollama pull llama3.1`.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: null,
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o'],
    requiresKey: true,
    docsUrl: 'https://platform.openai.com/api-keys',
    note: 'Paid, but gpt-4o-mini is cheap.',
  },
  {
    id: 'custom',
    label: 'Custom (OpenAI-compatible)',
    baseUrl: '',
    defaultModel: '',
    models: [],
    requiresKey: true,
    docsUrl: '',
    note: 'Any OpenAI-compatible endpoint. Enter base URL + model yourself.',
  },
];

export const PRESET_IDS = AI_PROVIDER_PRESETS.map((p) => p.id);
