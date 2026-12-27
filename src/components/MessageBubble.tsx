import { useState } from 'react'
import { IconCheck, IconCopy, IconSpark, IconUser } from '@/components/Icons'
import { Markdown } from '@/components/Markdown'
import { ToolTrace } from '@/components/ToolTrace'
import { formatClock } from '@/lib/time'
import type { Message } from '@/types'

export function MessageBubble({ message, streaming }: { message: Message; streaming?: boolean }) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'
  const showCursor = Boolean(streaming && !isUser)

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article className={`bubble ${isUser ? 'bubble--user' : 'bubble--assistant'}`}>
      <div className={`avatar ${isUser ? 'avatar--user' : 'avatar--assistant'}`}>
        {isUser ? <IconUser /> : <IconSpark />}
      </div>
      <div className="bubble__body">
        <header className="bubble__meta">
          <strong>{isUser ? 'You' : 'Assistant'}</strong>
          <time dateTime={new Date(message.createdAt).toISOString()}>{formatClock(message.createdAt)}</time>
        </header>
        {message.toolCalls?.length ? <ToolTrace tools={message.toolCalls} /> : null}
        {message.content ? (
          isUser ? (
            <p className="bubble__plain">{message.content}</p>
          ) : (
            <Markdown content={message.content} />
          )
        ) : showCursor ? (
          <p className="bubble__thinking">Thinking</p>
        ) : null}
        {showCursor ? <span className="cursor" aria-hidden="true" /> : null}
        {message.error ? <p className="bubble__error">{message.error}</p> : null}
        {message.content && !isUser ? (
          <div className="bubble__actions">
            <button type="button" className="ghost-btn" onClick={() => void copy()}>
              {copied ? <IconCheck /> : <IconCopy />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        ) : null}
      </div>
    </article>
  )
}
