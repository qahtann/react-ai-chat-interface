import { useMemo, useState } from 'react'
import { IconCheck, IconChevron, IconWrench } from '@/components/Icons'
import { formatDuration } from '@/lib/time'
import type { ToolCall } from '@/types'

function pretty(value: unknown): string {
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2)
    } catch {
      return value
    }
  }
  return JSON.stringify(value, null, 2)
}

function ToolCard({ tool }: { tool: ToolCall }) {
  const [open, setOpen] = useState(tool.status !== 'success')
  const duration =
    tool.startedAt && tool.endedAt ? formatDuration(tool.endedAt - tool.startedAt) : null

  const statusLabel = useMemo(() => {
    if (tool.status === 'queued') return 'queued'
    if (tool.status === 'running') return 'running'
    if (tool.status === 'error') return 'failed'
    return duration ? `done · ${duration}` : 'done'
  }, [duration, tool.status])

  return (
    <article className={`tool-card tool-card--${tool.status}`}>
      <button type="button" className="tool-card__head" onClick={() => setOpen((value) => !value)}>
        <span className="tool-card__icon">
          {tool.status === 'success' ? <IconCheck /> : <IconWrench />}
        </span>
        <span className="tool-card__name">{tool.name}</span>
        <span className={`tool-status tool-status--${tool.status}`}>
          {tool.status === 'running' ? <span className="pulse" /> : null}
          {statusLabel}
        </span>
        <IconChevron className={`chevron ${open ? 'chevron--open' : ''}`} />
      </button>
      {open ? (
        <div className="tool-card__body">
          <section>
            <h4>Arguments</h4>
            <pre>{pretty(tool.arguments)}</pre>
          </section>
          {tool.result ? (
            <section>
              <h4>Result</h4>
              <pre>{pretty(tool.result)}</pre>
            </section>
          ) : null}
          {tool.error ? (
            <section>
              <h4>Error</h4>
              <pre className="tool-card__error">{tool.error}</pre>
            </section>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export function ToolTrace({ tools }: { tools: ToolCall[] }) {
  if (!tools.length) return null
  return (
    <ol className="tool-trace">
      {tools.map((tool) => (
        <li key={tool.id}>
          <ToolCard tool={tool} />
        </li>
      ))}
    </ol>
  )
}
