import { useCallback, useMemo, useState } from 'react'
import { createId } from '@/lib/ids'
import {
  loadActiveId,
  loadConversations,
  saveActiveId,
  saveConversations,
} from '@/lib/storage'
import { titleFromPrompt } from '@/lib/time'
import type { Conversation, Message } from '@/types'

function persist(next: Conversation[], activeId: string | null) {
  saveConversations(next)
  saveActiveId(activeId)
}

function sorted(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => b.updatedAt - a.updatedAt)
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(() => sorted(loadConversations()))
  const [activeId, setActiveId] = useState<string | null>(() => {
    const list = loadConversations()
    const stored = loadActiveId()
    if (stored && list.some((item) => item.id === stored)) return stored
    return list[0]?.id ?? null
  })

  const ordered = useMemo(() => sorted(conversations), [conversations])

  const active = useMemo(
    () => ordered.find((item) => item.id === activeId) ?? null,
    [ordered, activeId],
  )

  const select = useCallback((id: string) => {
    setActiveId(id)
    saveActiveId(id)
  }, [])

  const createConversation = useCallback(() => {
    const conversation: Conversation = {
      id: createId('convo'),
      title: 'New chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    }
    setConversations((current) => {
      const next = [conversation, ...current]
      persist(next, conversation.id)
      return next
    })
    setActiveId(conversation.id)
    return conversation
  }, [])

  const ensureActive = useCallback(() => {
    if (active) return active
    return createConversation()
  }, [active, createConversation])

  const updateConversation = useCallback(
    (id: string, updater: (conversation: Conversation) => Conversation) => {
      setConversations((current) => {
        const next = current.map((item) => (item.id === id ? updater(item) : item))
        persist(next, activeId)
        return next
      })
    },
    [activeId],
  )

  const appendMessage = useCallback(
    (conversationId: string, message: Message) => {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        updatedAt: Date.now(),
        title:
          conversation.messages.length === 0 && message.role === 'user'
            ? titleFromPrompt(message.content)
            : conversation.title,
        messages: [...conversation.messages, message],
      }))
    },
    [updateConversation],
  )

  const patchMessage = useCallback(
    (conversationId: string, messageId: string, patch: (message: Message) => Message) => {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        updatedAt: Date.now(),
        messages: conversation.messages.map((message) =>
          message.id === messageId ? patch(message) : message,
        ),
      }))
    },
    [updateConversation],
  )

  const rename = useCallback(
    (id: string, title: string) => {
      updateConversation(id, (conversation) => ({
        ...conversation,
        title: title.trim() || conversation.title,
        updatedAt: Date.now(),
      }))
    },
    [updateConversation],
  )

  const remove = useCallback((id: string) => {
    setConversations((current) => {
      const next = current.filter((item) => item.id !== id)
      const nextActive = id === activeId ? (next[0]?.id ?? null) : activeId
      persist(next, nextActive)
      setActiveId(nextActive)
      return next
    })
  }, [activeId])

  const clearAll = useCallback(() => {
    setConversations([])
    setActiveId(null)
    persist([], null)
  }, [])

  return {
    conversations: ordered,
    active,
    activeId,
    select,
    createConversation,
    ensureActive,
    appendMessage,
    patchMessage,
    rename,
    remove,
    clearAll,
  }
}
