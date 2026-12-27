import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react'
import { IconSend, IconStop } from '@/components/Icons'

const SUGGESTIONS = [
  'What is the weather in Tokyo?',
  'Search for patterns in streaming chat UIs',
  'Run a short JavaScript snippet',
  'Read src/hooks/useChat.ts and explain it',
]

export function Composer({
  streaming,
  disabled,
  onSend,
  onStop,
}: {
  streaming: boolean
  disabled?: boolean
  onSend: (text: string) => void
  onStop: () => void
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  function resize() {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const value = ref.current?.value ?? ''
    if (!value.trim() || streaming) return
    onSend(value)
    if (ref.current) {
      ref.current.value = ''
      ref.current.style.height = 'auto'
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <div className="composer__hints">
        {SUGGESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            disabled={streaming || disabled}
            onClick={() => onSend(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="composer__box">
        <label className="sr-only" htmlFor="prompt">
          Message
        </label>
        <textarea
          id="prompt"
          ref={ref}
          rows={1}
          placeholder="Message the assistant…  Enter to send, Shift+Enter for a new line"
          disabled={disabled}
          onInput={resize}
          onKeyDown={onKeyDown}
        />
        {streaming ? (
          <button type="button" className="icon-btn icon-btn--danger" onClick={onStop} aria-label="Stop generating">
            <IconStop />
          </button>
        ) : (
          <button type="submit" className="icon-btn icon-btn--accent" aria-label="Send message">
            <IconSend />
          </button>
        )}
      </div>
    </form>
  )
}
