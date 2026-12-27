export type Role = 'user' | 'assistant' | 'system'

export type ToolStatus = 'queued' | 'running' | 'success' | 'error'

export type Provider = 'demo' | 'openai'

export type Theme = 'dark' | 'light' | 'system'

export interface ToolCall {
  id: string
  name: string
  arguments: Record<string, unknown>
  status: ToolStatus
  result?: string
  error?: string
  startedAt?: number
  endedAt?: number
}

export interface Message {
  id: string
  role: Role
  content: string
  createdAt: number
  toolCalls?: ToolCall[]
  error?: string
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: Message[]
}

export interface Settings {
  provider: Provider
  apiBaseUrl: string
  apiKey: string
  model: string
  systemPrompt: string
  temperature: number
  theme: Theme
}

export interface ChatCallbacks {
  onAssistantStart: (message: Message) => void
  onToken: (delta: string) => void
  onToolUpsert: (tool: ToolCall) => void
  onError: (message: string) => void
  onDone: () => void
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'demo',
  apiBaseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  systemPrompt:
    'You are a precise, helpful assistant. Prefer short answers unless the user asks for depth. When you use tools, explain what you found in plain language.',
  temperature: 0.7,
  theme: 'dark',
}

export const OPENAI_TOOLS = [
  {
    type: 'function' as const,
    function: {
      name: 'web_search',
      description: 'Search the public web for current information.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'run_code',
      description: 'Execute a short snippet of code and return stdout.',
      parameters: {
        type: 'object',
        properties: {
          language: { type: 'string' },
          code: { type: 'string' },
        },
        required: ['language', 'code'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'read_file',
      description: 'Read a project file by path.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_weather',
      description: 'Look up current weather for a city.',
      parameters: {
        type: 'object',
        properties: {
          city: { type: 'string' },
        },
        required: ['city'],
      },
    },
  },
]
