import { createId } from '@/lib/ids'
import type { ChatCallbacks, Message, ToolCall } from '@/types'

type Scenario = {
  preface: string
  tools: Array<{
    name: string
    arguments: Record<string, unknown>
    result: string
    delayMs: number
  }>
  answer: string
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(resolve, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

async function streamText(text: string, onToken: (delta: string) => void, signal: AbortSignal) {
  const tokens = text.split(/(\s+)/)
  for (const token of tokens) {
    if (!token) continue
    await wait(18 + Math.floor(Math.random() * 28), signal)
    onToken(token)
  }
}

function pickScenario(prompt: string): Scenario {
  const text = prompt.toLowerCase()

  if (/\bweather\b|\bforecast\b|\btemperature\b/.test(text)) {
    const city = extractCity(prompt) ?? 'Tokyo'
    return {
      preface: `I'll look up the current conditions in ${city}, then summarise what you need to know.`,
      tools: [
        {
          name: 'get_weather',
          arguments: { city, units: 'metric' },
          result: JSON.stringify(
            {
              city,
              temp_c: 12,
              condition: 'Clear',
              humidity: 41,
              wind_kmh: 14,
              source: 'demo-weather',
            },
            null,
            2,
          ),
          delayMs: 720,
        },
      ],
      answer: `**${city}** is currently **12°C** and clear, with humidity at 41% and a light 14 km/h breeze.\n\nThat is simulated demo data — switch the provider in Settings to a live OpenAI-compatible API when you want real results.`,
    }
  }

  if (/\bsearch\b|\bnews\b|\blook up\b|\bfind\b/.test(text)) {
    const query = prompt.replace(/^(please\s+)?(search|look up|find)\s+(for\s+)?/i, '').trim() || prompt
    return {
      preface: 'I will search first, then pull the useful bits into a short briefing.',
      tools: [
        {
          name: 'web_search',
          arguments: { query, recency: 'week' },
          result: JSON.stringify(
            {
              query,
              results: [
                {
                  title: 'Streaming chat UIs: tokens, tools, and traces',
                  url: 'https://example.com/streaming-chat',
                  snippet: 'How to render partial tokens and nested tool calls without layout jump.',
                },
                {
                  title: 'OpenAI-compatible tool calling over SSE',
                  url: 'https://example.com/sse-tools',
                  snippet: 'Delta-shaped tool_calls arrive incrementally; assemble name and arguments by index.',
                },
              ],
            },
            null,
            2,
          ),
          delayMs: 900,
        },
      ],
      answer: `Here is a condensed briefing for **${query}**:\n\n1. Stream tokens as they arrive; keep the assistant bubble mounted so the cursor does not jump.\n2. Treat tool calls as first-class timeline events, not hidden JSON.\n3. Persist conversations locally so history survives a refresh.\n\nSources in this demo are synthetic. Point Settings at your own API for live search.`,
    }
  }

  if (/\bcode\b|\brun\b|\bpython\b|\bjavascript\b|\bscript\b/.test(text)) {
    return {
      preface: 'I will sketch a small snippet, execute it in the sandbox, then explain the output.',
      tools: [
        {
          name: 'run_code',
          arguments: {
            language: 'javascript',
            code: 'const n = 8\nconsole.log([...Array(n)].map((_, i) => (i * (i + 1)) / 2).join(", "))',
          },
          result: JSON.stringify(
            {
              exitCode: 0,
              stdout: '0, 1, 3, 6, 10, 15, 21, 28',
              durationMs: 14,
            },
            null,
            2,
          ),
          delayMs: 640,
        },
      ],
      answer: `The sandbox printed triangular numbers for \`n = 8\`:\n\n\`\`\`\n0, 1, 3, 6, 10, 15, 21, 28\n\`\`\`\n\nEach value is \`i(i+1)/2\`. Ask for a different language or a larger snippet and I will run that instead (demo interpreter).`,
    }
  }

  if (/\bfile\b|\bread\b|\bopen\b|\bsrc\b/.test(text)) {
    return {
      preface: 'I will open the likely source file and then describe what it is doing.',
      tools: [
        {
          name: 'read_file',
          arguments: { path: 'src/hooks/useChat.ts' },
          result: [
            'export function useChat(...) {',
            '  const send = async (text) => {',
            '    abortRef.current?.abort()',
            '    const controller = new AbortController()',
            '    await stream(settings, messages, callbacks, controller.signal)',
            '  }',
            '}',
          ].join('\n'),
          delayMs: 480,
        },
      ],
      answer: `\`src/hooks/useChat.ts\` is the conversation driver: it appends the user message, starts an assistant placeholder, then fans streaming tokens and tool updates into that placeholder.\n\nStop uses \`AbortController\`, so a click on **Stop** cancels both the demo timer loop and a live SSE request.`,
    }
  }

  return {
    preface: 'I will inspect the request, fetch a little context, then answer directly.',
    tools: [
      {
        name: 'web_search',
        arguments: { query: prompt.slice(0, 80) },
        result: JSON.stringify(
          {
            matches: 2,
            note: 'Demo retrieval only. No network call was made.',
          },
          null,
          2,
        ),
        delayMs: 520,
      },
    ],
    answer: buildGenericAnswer(prompt),
  }
}

function buildGenericAnswer(prompt: string): string {
  return [
    `You asked: *${escapeMd(prompt)}*`,
    '',
    'This interface is running in **demo mode**. It streams tokens, shows tool traces, and stores chats in `localStorage` — no API key required.',
    '',
    '### What you can try',
    '- Ask about **weather** in a city',
    '- Say **search** or **news** to see a retrieval trace',
    '- Mention **code** to visualise a sandbox run',
    '- Ask it to **read a file**',
    '',
    'Open **Settings** and switch the provider to an OpenAI-compatible endpoint when you want live models.',
  ].join('\n')
}

function extractCity(prompt: string): string | null {
  const match = prompt.match(/\bin\s+([A-Za-z][A-Za-z]+(?:\s+[A-Za-z][A-Za-z]+)?)/i)
  if (!match?.[1]) return null
  return match[1].replace(/\b\w/g, (char) => char.toUpperCase())
}

function escapeMd(value: string): string {
  return value.replace(/[*_`]/g, '\\$&')
}

export async function streamDemo(
  messages: Message[],
  callbacks: ChatCallbacks,
  signal: AbortSignal,
): Promise<void> {
  const lastUser = [...messages].reverse().find((message) => message.role === 'user')
  const scenario = pickScenario(lastUser?.content ?? '')

  callbacks.onAssistantStart({
    id: createId('msg'),
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
    toolCalls: [],
  })

  await streamText(scenario.preface + '\n\n', callbacks.onToken, signal)

  for (const step of scenario.tools) {
    const tool: ToolCall = {
      id: createId('tool'),
      name: step.name,
      arguments: step.arguments,
      status: 'queued',
    }
    callbacks.onToolUpsert(tool)
    await wait(160, signal)

    const startedAt = Date.now()
    callbacks.onToolUpsert({ ...tool, status: 'running', startedAt })
    await wait(step.delayMs, signal)
    callbacks.onToolUpsert({
      ...tool,
      status: 'success',
      startedAt,
      endedAt: Date.now(),
      result: step.result,
    })
    await wait(120, signal)
  }

  await streamText(scenario.answer, callbacks.onToken, signal)
  callbacks.onDone()
}
