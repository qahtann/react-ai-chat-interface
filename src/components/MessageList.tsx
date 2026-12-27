import { useEffect, useRef } from 'react'
import { MessageBubble } from '@/components/MessageBubble'
import type { Message } from '@/types'

export function MessageList({ messages, streaming }: { messages: Message[]; streaming: boolean }) {
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, streaming])

  return (
    <div className="transcript" role="log" aria-live="polite">
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id}
          message={message}
          streaming={streaming && index === messages.length - 1 && message.role === 'assistant'}
        />
      ))}
      <div ref={endRef} />
    </div>
  )
}
