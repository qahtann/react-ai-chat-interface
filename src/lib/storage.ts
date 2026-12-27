import { DEFAULT_SETTINGS, type Conversation, type Settings } from '@/types'

const CONVERSATIONS_KEY = 'aichat.conversations.v1'
const SETTINGS_KEY = 'aichat.settings.v1'
const ACTIVE_KEY = 'aichat.activeConversation.v1'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function loadConversations(): Conversation[] {
  const list = readJson<Conversation[]>(CONVERSATIONS_KEY, [])
  return Array.isArray(list) ? list : []
}

export function saveConversations(conversations: Conversation[]): void {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations))
}

export function loadActiveId(): string | null {
  return localStorage.getItem(ACTIVE_KEY)
}

export function saveActiveId(id: string | null): void {
  if (!id) {
    localStorage.removeItem(ACTIVE_KEY)
    return
  }
  localStorage.setItem(ACTIVE_KEY, id)
}

export function loadSettings(): Settings {
  const stored = readJson<Partial<Settings>>(SETTINGS_KEY, {})
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    apiBaseUrl: stored.apiBaseUrl || import.meta.env.VITE_API_BASE_URL || DEFAULT_SETTINGS.apiBaseUrl,
    model: stored.model || import.meta.env.VITE_API_MODEL || DEFAULT_SETTINGS.model,
    apiKey: stored.apiKey || import.meta.env.VITE_API_KEY || '',
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function exportConversations(conversations: Conversation[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      conversations,
    },
    null,
    2,
  )
}
