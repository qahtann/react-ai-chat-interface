import { createId } from '@/lib/ids'
import { readSseStream } from '@/lib/sse'
import { OPENAI_TOOLS, type ChatCallbacks, type Message, type Settings } from '@/types'

type ToolDelta = {
  index: number
  id?: string
  function?: {
    name?: string
    arguments?: string
  }
}

type StreamChoice = {
  delta?: {
    content?: string | null
    tool_calls?: ToolDelta[]
  }
  finish_reason?: string | null
}

export async function streamOpenAI(
  settings: Settings,
  messages: Message[],
  callbacks: ChatCallbacks,
  signal: AbortSignal,
): Promise<void> {
  const url = `${settings.apiBaseUrl.replace(/\/$/, '')}/chat/completions`
  const payload = {
    model: settings.model,
    stream: true,
    temperature: settings.temperature,
    tools: OPENAI_TOOLS,
    messages: toApiMessages(settings, messages),
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (settings.apiKey) {
    headers.Authorization = `Bearer ${settings.apiKey}`
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
  })

  if (!response.ok) {
    const detail = await safeReadError(response)
    throw new Error(detail || `Request failed with ${response.status}`)
  }

  callbacks.onAssistantStart({
    id: createId('msg'),
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
    toolCalls: [],
  })

  const toolBuffers = new Map<number, { id: string; name: string; args: string }>()

  await readSseStream(
    response,
    (raw) => {
      let json: { choices?: StreamChoice[]; error?: { message?: string } }
      try {
        json = JSON.parse(raw) as typeof json
      } catch {
        return false
      }

      if (json.error?.message) {
        callbacks.onError(json.error.message)
        return true
      }

      const choice = json.choices?.[0]
      if (!choice) return false

      if (choice.delta?.content) {
        callbacks.onToken(choice.delta.content)
      }

      for (const delta of choice.delta?.tool_calls ?? []) {
        const existing = toolBuffers.get(delta.index) ?? {
          id: delta.id ?? createId('tool'),
          name: '',
          args: '',
        }
        if (delta.id) existing.id = delta.id
        if (delta.function?.name) existing.name += delta.function.name
        if (delta.function?.arguments) existing.args += delta.function.arguments
        toolBuffers.set(delta.index, existing)

        callbacks.onToolUpsert({
          id: existing.id,
          name: existing.name || 'function',
          arguments: parseArgs(existing.args),
          status: 'running',
          startedAt: Date.now(),
        })
      }

      if (choice.finish_reason === 'tool_calls') {
        for (const tool of toolBuffers.values()) {
          callbacks.onToolUpsert({
            id: tool.id,
            name: tool.name,
            arguments: parseArgs(tool.args),
            status: 'success',
            result:
              'Tool call received from the model. Execute it on your backend to return a result.',
            startedAt: Date.now(),
            endedAt: Date.now(),
          })
        }
      }

      return false
    },
    signal,
  )

  callbacks.onDone()
}

function toApiMessages(settings: Settings, messages: Message[]) {
  const apiMessages: Array<Record<string, unknown>> = [
    { role: 'system', content: settings.systemPrompt },
  ]

  for (const message of messages) {
    if (message.role === 'assistant' && message.toolCalls?.length) {
      apiMessages.push({
        role: 'assistant',
        content: message.content || null,
        tool_calls: message.toolCalls.map((tool) => ({
          id: tool.id,
          type: 'function',
          function: {
            name: tool.name,
            arguments: JSON.stringify(tool.arguments),
          },
        })),
      })
      for (const tool of message.toolCalls) {
        apiMessages.push({
          role: 'tool',
          tool_call_id: tool.id,
          content: tool.result ?? tool.error ?? '',
        })
      }
      continue
    }
    apiMessages.push({ role: message.role, content: message.content })
  }

  return apiMessages
}

function parseArgs(raw: string): Record<string, unknown> {
  if (!raw.trim()) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return { value: parsed }
  } catch {
    return { raw }
  }
}

async function safeReadError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: { message?: string } }
    return data.error?.message ?? response.statusText
  } catch {
    return response.statusText
  }
}
