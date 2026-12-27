import { IconSpark } from '@/components/Icons'

export function EmptyState() {
  return (
    <div className="empty">
      <div className="empty__mark">
        <IconSpark />
      </div>
      <h1>Ask, stream, inspect</h1>
      <p>
        Start a conversation. Responses arrive token by token, tool calls appear as a live trace, and every chat is
        kept in this browser.
      </p>
      <ul>
        <li>Streaming tokens with a stop control</li>
        <li>Conversation history in the sidebar</li>
        <li>Tool arguments, status, and results in-line</li>
      </ul>
    </div>
  )
}
