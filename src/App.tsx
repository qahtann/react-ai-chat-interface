import { useEffect, useState } from 'react'
import { Composer } from '@/components/Composer'
import { EmptyState } from '@/components/EmptyState'
import { IconSidebar } from '@/components/Icons'
import { MessageList } from '@/components/MessageList'
import { SettingsModal } from '@/components/SettingsModal'
import { Sidebar } from '@/components/Sidebar'
import { useChat } from '@/hooks/useChat'
import { useConversations } from '@/hooks/useConversations'
import { useSettings } from '@/hooks/useSettings'
import { exportConversations } from '@/lib/storage'

export default function App() {
  const { settings, updateSettings } = useSettings()
  const conversations = useConversations()
  const { send, stop, streaming } = useChat(conversations, settings)
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 900)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 900) setSidebarOpen(true)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  function handleNew() {
    if (streaming) stop()
    conversations.createConversation()
    if (window.innerWidth <= 900) setSidebarOpen(false)
  }

  function handleDelete(id: string) {
    if (id === conversations.activeId && streaming) stop()
    conversations.remove(id)
  }

  function handleSelect(id: string) {
    if (streaming) stop()
    conversations.select(id)
    if (window.innerWidth <= 900) setSidebarOpen(false)
  }

  function handleExport() {
    const blob = new Blob([exportConversations(conversations.conversations)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'ai-chat-history.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const messages = conversations.active?.messages ?? []

  return (
    <div className="shell">
      <Sidebar
        open={sidebarOpen}
        conversations={conversations.conversations}
        activeId={conversations.activeId}
        onClose={() => setSidebarOpen(false)}
        onNew={handleNew}
        onSelect={handleSelect}
        onRename={conversations.rename}
        onDelete={handleDelete}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <main className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((value) => !value)}
          >
            <IconSidebar />
          </button>
          <div className="topbar__title">
            <strong>{conversations.active?.title ?? 'New chat'}</strong>
            <span>{settings.provider === 'demo' ? 'Demo engine' : settings.model}</span>
          </div>
          {streaming ? <span className="live">Streaming</span> : <span className="idle">Idle</span>}
        </header>
        {messages.length === 0 ? <EmptyState /> : <MessageList messages={messages} streaming={streaming} />}
        <Composer streaming={streaming} onSend={(text) => void send(text)} onStop={stop} />
      </main>
      {settingsOpen ? (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
          onClearHistory={() => {
            if (window.confirm('Delete all conversations stored in this browser?')) {
              if (streaming) stop()
              conversations.clearAll()
            }
          }}
          onExport={handleExport}
        />
      ) : null}
    </div>
  )
}
