import { useCallback, useRef, useState } from 'react'
import { createId } from '@/lib/ids'
import { streamDemo } from '@/lib/mock-engine'
import { streamOpenAI } from '@/lib/openai'
import type { Message, Settings, ToolCall } from '@/types'

type ConversationApi = {
  active: { id: string; messages: Message[] } | null
  ensureActive: () => { id: string; messages: Message[] }
  appendMessage: (conversationId: string, message: Message) => void
  patchMessage: (
    conversationId: string,
    messageId: string,
    patch: (message: Message) => Message,
  ) => void
}

export function useChat(conversations: ConversationApi, settings: Settings) {
  const [streaming, setStreaming] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const assistantIdRef = useRef<string | null>(null)

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
  }, [])

  const send = useCallback(
    async (text: string) => {
      const content = text.trim()
      if (!content || streaming) return

      const conversation = conversations.ensureActive()
      const userMessage: Message = {
        id: createId('msg'),
        role: 'user',
        content,
        createdAt: Date.now(),
      }
      conversations.appendMessage(conversation.id, userMessage)

      const history: Message[] = [...conversation.messages, userMessage]
      const controller = new AbortController()
      abortRef.current = controller
      assistantIdRef.current = null
      setStreaming(true)

      const conversationId = conversation.id

      const callbacks = {
        onAssistantStart: (message: Message) => {
          assistantIdRef.current = message.id
          conversations.appendMessage(conversationId, message)
        },
        onToken: (delta: string) => {
          const id = assistantIdRef.current
          if (!id) return
          conversations.patchMessage(conversationId, id, (message) => ({
            ...message,
            content: message.content + delta,
          }))
        },
        onToolUpsert: (tool: ToolCall) => {
          const id = assistantIdRef.current
          if (!id) return
          conversations.patchMessage(conversationId, id, (message) => {
            const current = message.toolCalls ?? []
            const index = current.findIndex((item) => item.id === tool.id)
            const toolCalls =
              index === -1
                ? [...current, tool]
                : current.map((item, i) => (i === index ? { ...item, ...tool } : item))
            return { ...message, toolCalls }
          })
        },
        onError: (error: string) => {
          const id = assistantIdRef.current
          if (!id) return
          conversations.patchMessage(conversationId, id, (message) => ({
            ...message,
            error,
          }))
        },
        onDone: () => {
          setStreaming(false)
        },
      }

      try {
        if (settings.provider === 'openai') {
          await streamOpenAI(settings, history, callbacks, controller.signal)
        } else {
          await streamDemo(history, callbacks, controller.signal)
        }
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          const id = assistantIdRef.current
          if (id) {
            conversations.patchMessage(conversationId, id, (message) => ({
              ...message,
              content: message.content || 'Generation stopped.',
            }))
          }
        } else {
          const message: Message = {
            id: assistantIdRef.current ?? createId('msg'),
            role: 'assistant',
            content: '',
            createdAt: Date.now(),
            error: error instanceof Error ? error.message : 'Something went wrong.',
          }
          if (assistantIdRef.current) {
            conversations.patchMessage(conversationId, message.id, () => message)
          } else {
            conversations.appendMessage(conversationId, message)
          }
        }
      } finally {
        setStreaming(false)
        abortRef.current = null
      }
    },
    [conversations, settings, streaming],
  )

  return { send, stop, streaming }
}
