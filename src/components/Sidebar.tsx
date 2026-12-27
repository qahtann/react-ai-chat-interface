import { useMemo, useState } from 'react'
import { IconMessage, IconPencil, IconPlus, IconSearch, IconSettings, IconTrash } from '@/components/Icons'
import { formatRelativeDay } from '@/lib/time'
import type { Conversation } from '@/types'

type Group = { label: string; items: Conversation[] }

function groupConversations(conversations: Conversation[]): Group[] {
  const buckets = new Map<string, Conversation[]>()
  for (const item of conversations) {
    const label = formatRelativeDay(item.updatedAt)
    const list = buckets.get(label) ?? []
    list.push(item)
    buckets.set(label, list)
  }
  return [...buckets.entries()].map(([label, items]) => ({ label, items }))
}

export function Sidebar({
  open,
  conversations,
  activeId,
  onClose,
  onNew,
  onSelect,
  onRename,
  onDelete,
  onOpenSettings,
}: {
  open: boolean
  conversations: Conversation[]
  activeId: string | null
  onClose: () => void
  onNew: () => void
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  onOpenSettings: () => void
}) {
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return conversations
    return conversations.filter((item) => item.title.toLowerCase().includes(needle))
  }, [conversations, query])

  const groups = useMemo(() => groupConversations(filtered), [filtered])

  return (
    <>
      {open ? <button type="button" className="backdrop" aria-label="Close sidebar" onClick={onClose} /> : null}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <span className="logo-mark" />
          <div>
            <strong>AI Chat</strong>
            <p>Streaming · history · tools</p>
          </div>
        </div>
        <button type="button" className="new-chat" onClick={onNew}>
          <IconPlus />
          New chat
        </button>
        <label className="search">
          <IconSearch />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
          />
        </label>
        <nav className="history" aria-label="Conversation history">
          {groups.length === 0 ? (
            <p className="history__empty">No conversations yet.</p>
          ) : (
            groups.map((group) => (
              <section key={group.label}>
                <h2>{group.label}</h2>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.id} className={item.id === activeId ? 'is-active' : ''}>
                      {editingId === item.id ? (
                        <input
                          className="rename-input"
                          defaultValue={item.title}
                          autoFocus
                          onBlur={(event) => {
                            onRename(item.id, event.target.value)
                            setEditingId(null)
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              onRename(item.id, event.currentTarget.value)
                              setEditingId(null)
                            }
                            if (event.key === 'Escape') setEditingId(null)
                          }}
                        />
                      ) : (
                        <button type="button" className="history__item" onClick={() => onSelect(item.id)}>
                          <IconMessage />
                          <span>{item.title}</span>
                        </button>
                      )}
                      <div className="history__actions">
                        <button type="button" aria-label="Rename" onClick={() => setEditingId(item.id)}>
                          <IconPencil />
                        </button>
                        <button type="button" aria-label="Delete" onClick={() => onDelete(item.id)}>
                          <IconTrash />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </nav>
        <button type="button" className="sidebar__settings" onClick={onOpenSettings}>
          <IconSettings />
          Settings
        </button>
      </aside>
    </>
  )
}
