export async function readSseStream(
  response: Response,
  onEvent: (payload: string) => boolean | void,
  signal?: AbortSignal,
): Promise<void> {
  if (!response.body) {
    throw new Error('The API response did not include a readable stream.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const cancel = () => {
    void reader.cancel()
  }
  signal?.addEventListener('abort', cancel, { once: true })

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n').replace(/\r/g, '\n')

      let separator = buffer.indexOf('\n\n')
      while (separator !== -1) {
        const chunk = buffer.slice(0, separator)
        buffer = buffer.slice(separator + 2)
        const stopped = dispatchChunk(chunk, onEvent)
        if (stopped) return
        separator = buffer.indexOf('\n\n')
      }
    }

    if (buffer.trim()) {
      dispatchChunk(buffer, onEvent)
    }
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}

function dispatchChunk(chunk: string, onEvent: (payload: string) => boolean | void): boolean {
  const lines = chunk.split('\n')
  const dataLines: string[] = []

  for (const line of lines) {
    if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart())
    }
  }

  if (dataLines.length === 0) return false
  const payload = dataLines.join('\n')
  if (payload === '[DONE]') return true
  return Boolean(onEvent(payload))
}
