# React AI Chat Interface

A browser chat UI for talking to an assistant with **streaming tokens**, **conversation history**, and a live **tool-execution trace**.

It ships with an offline **demo engine** so you can use the product immediately, plus an **OpenAI-compatible** client for a real model.

For technical support, questions, or collaboration opportunities, feel free to contact me at [gmail: scoooterhub8@gmail.com, telegram: https://t.me/qahtan_n].

## Features

- Token-by-token streaming with a blinking cursor and **Stop**
- Sidebar history: create, search, rename, delete, grouped by date
- Persistence in `localStorage` (survives refresh)
- Tool visualisation: queued → running → success/error, with arguments, duration, and result JSON
- Markdown replies (GFM, fenced code with copy)
- Demo provider that simulates `web_search`, `get_weather`, `run_code`, and `read_file`
- Live provider: `POST /chat/completions` with SSE (`data:` events) and incremental `tool_calls`
- Dark / light / system theme, system prompt, temperature
- Export chats as JSON
- Responsive layout (collapsible sidebar under 900px)

## Stack

- React 19 + TypeScript
- Vite 6
- `react-markdown` + `remark-gfm`
- CSS custom properties (no UI kit)

## Quick start

Dependencies are listed in `package.json` but **not installed** in this tree.

```bash
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

```bash
npm run build
npm run preview
```

## Using it

Demo mode is on by default. Suggested prompts:

- `What is the weather in Tokyo?`
- `Search for patterns in streaming chat UIs`
- `Run a short JavaScript snippet`
- `Read src/hooks/useChat.ts and explain it`

Keyboard:

- `Enter` send
- `Shift+Enter` newline

To talk to a real model: **Settings → Provider → OpenAI-compatible API**, then set base URL, model, and API key. The key stays in this browser only.

Optional env file (copy `.env.example` to `.env.local`):

```
VITE_API_BASE_URL=https://api.openai.com/v1
VITE_API_MODEL=gpt-4o-mini
VITE_API_KEY=
```

Any server that implements OpenAI chat completions + SSE should work (OpenAI, Azure-compatible proxies, local gateways, etc.).

## Layout of the code

```
src/
  App.tsx                 Shell: sidebar + transcript + composer
  components/             UI: messages, tools, settings, markdown
  hooks/
    useChat.ts            Send / stop / stream fan-in
    useConversations.ts   History CRUD + persistence
    useSettings.ts        Provider, theme, model
  lib/
    mock-engine.ts        Offline streaming + tool scenarios
    openai.ts             Live SSE client
    sse.ts                Incremental `data:` parser
    storage.ts            localStorage
  types/index.ts          Message, ToolCall, Settings
```

Streaming path:

1. `Composer` calls `useChat.send`
2. A user message is appended, then an assistant placeholder
3. Demo timers **or** the SSE reader emit tokens and tool upserts
4. `patchMessage` merges those into the active conversation
5. `AbortController` backs **Stop** for both providers

## Notes

- Demo tools never hit the network. They exist so the trace UI can be exercised without keys.
- The live client **displays** model tool calls. Executing those tools and feeding results back is a backend job; the UI shows the call payload and a placeholder result.
- Do not commit `.env.local` or real API keys.

## Contact Information

- Gmail: scoooterhub8@gmail.com
- Telegram: https://t.me/qahtan_n
