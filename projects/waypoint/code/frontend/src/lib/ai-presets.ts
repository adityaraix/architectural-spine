import type { LlmProviderKind } from '@/types/api';

export interface Preset {
  id: string;
  label: string;
  kind: LlmProviderKind;
  baseUrl?: string;
  model: string;
  needsKey: boolean;
  /** Where to get a key, shown as plain text (no link is followed automatically). */
  keyFrom?: string;
  /** Whether a free option exists. Offers change, so this is a pointer, not a promise. */
  free?: string;
  privacy: string;
}

const REMOTE = 'Your prompts are sent to this company using your own API key. Check their data policy; free tiers may use prompts to improve their models.';

export const PRESETS: Preset[] = [
  { id: 'mock', label: 'Offline demo (no AI, no key)', kind: 'mock', model: 'mock', needsKey: false, privacy: 'Nothing leaves your machine. It returns canned example answers so you can try the features.' },
  { id: 'ollama', label: 'Ollama (local, free)', kind: 'openai_compatible', baseUrl: 'http://localhost:11434/v1', model: '', needsKey: false, free: 'Free: runs on your own computer.', privacy: 'Runs on your own machine. Nothing leaves it. Needs Ollama installed and a model pulled (for example: ollama pull qwen2.5:7b).' },
  { id: 'gemini', label: 'Google Gemini', kind: 'gemini', model: '', needsKey: true, keyFrom: 'Google AI Studio (aistudio.google.com)', free: 'Has a free tier with limits.', privacy: REMOTE },
  { id: 'groq', label: 'Groq', kind: 'openai_compatible', baseUrl: 'https://api.groq.com/openai/v1', model: '', needsKey: true, keyFrom: 'console.groq.com', free: 'Has a free tier with limits.', privacy: REMOTE },
  { id: 'openrouter', label: 'OpenRouter', kind: 'openai_compatible', baseUrl: 'https://openrouter.ai/api/v1', model: '', needsKey: true, keyFrom: 'openrouter.ai', free: 'Some models are free (names ending in :free).', privacy: REMOTE },
  { id: 'anthropic', label: 'Anthropic (Claude)', kind: 'anthropic', model: 'claude-sonnet-5-5', needsKey: true, keyFrom: 'console.anthropic.com', privacy: REMOTE },
  { id: 'openai', label: 'OpenAI', kind: 'openai_compatible', baseUrl: 'https://api.openai.com/v1', model: '', needsKey: true, keyFrom: 'platform.openai.com', privacy: REMOTE },
  { id: 'mistral', label: 'Mistral', kind: 'openai_compatible', baseUrl: 'https://api.mistral.ai/v1', model: '', needsKey: true, keyFrom: 'console.mistral.ai', free: 'Has a free tier with limits.', privacy: REMOTE },
  { id: 'deepseek', label: 'DeepSeek', kind: 'openai_compatible', baseUrl: 'https://api.deepseek.com/v1', model: '', needsKey: true, keyFrom: 'platform.deepseek.com', privacy: REMOTE },
  { id: 'together', label: 'Together AI', kind: 'openai_compatible', baseUrl: 'https://api.together.xyz/v1', model: '', needsKey: true, keyFrom: 'api.together.ai', privacy: REMOTE },
  { id: 'lmstudio', label: 'LM Studio (local, free)', kind: 'openai_compatible', baseUrl: 'http://localhost:1234/v1', model: '', needsKey: false, free: 'Free: runs on your own computer.', privacy: 'Runs on your own machine. Start its local server first.' },
  { id: 'other', label: 'Other (OpenAI-compatible)', kind: 'openai_compatible', baseUrl: '', model: '', needsKey: false, privacy: 'Any server that implements /chat/completions. Where your prompts go depends on the server you point this at.' },
];
