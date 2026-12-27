import { IconClose, IconDownload, IconTrash } from '@/components/Icons'
import type { Provider, Settings, Theme } from '@/types'

export function SettingsModal({
  settings,
  onChange,
  onClose,
  onClearHistory,
  onExport,
}: {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onClose: () => void
  onClearHistory: () => void
  onExport: () => void
}) {
  return (
    <div className="modal-root" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal__head">
          <div>
            <h2 id="settings-title">Settings</h2>
            <p>Demo mode works offline. Switch to an OpenAI-compatible API for live models.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <IconClose />
          </button>
        </header>

        <div className="modal__grid">
          <label>
            Provider
            <select
              value={settings.provider}
              onChange={(event) => onChange({ provider: event.target.value as Provider })}
            >
              <option value="demo">Demo (offline streaming + tools)</option>
              <option value="openai">OpenAI-compatible API</option>
            </select>
          </label>
          <label>
            Theme
            <select value={settings.theme} onChange={(event) => onChange({ theme: event.target.value as Theme })}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </select>
          </label>
          <label>
            Base URL
            <input
              value={settings.apiBaseUrl}
              onChange={(event) => onChange({ apiBaseUrl: event.target.value })}
              placeholder="https://api.openai.com/v1"
              disabled={settings.provider === 'demo'}
            />
          </label>
          <label>
            Model
            <input
              value={settings.model}
              onChange={(event) => onChange({ model: event.target.value })}
              placeholder="gpt-4o-mini"
              disabled={settings.provider === 'demo'}
            />
          </label>
          <label className="span-2">
            API key
            <input
              type="password"
              autoComplete="off"
              value={settings.apiKey}
              onChange={(event) => onChange({ apiKey: event.target.value })}
              placeholder="Stored only in this browser"
              disabled={settings.provider === 'demo'}
            />
          </label>
          <label className="span-2">
            System prompt
            <textarea
              rows={4}
              value={settings.systemPrompt}
              onChange={(event) => onChange({ systemPrompt: event.target.value })}
            />
          </label>
          <label>
            Temperature
            <div className="range">
              <input
                type="range"
                min="0"
                max="1.5"
                step="0.1"
                value={settings.temperature}
                onChange={(event) => onChange({ temperature: Number(event.target.value) })}
              />
              <span>{settings.temperature.toFixed(1)}</span>
            </div>
          </label>
        </div>

        <footer className="modal__foot">
          <button type="button" className="ghost-btn" onClick={onExport}>
            <IconDownload />
            Export history
          </button>
          <button type="button" className="ghost-btn ghost-btn--danger" onClick={onClearHistory}>
            <IconTrash />
            Clear chats
          </button>
        </footer>
      </div>
    </div>
  )
}
