import { EventSourceParserStream } from 'eventsource-parser/stream';

const endpoint = 'https://apigw.memtensor.cn/memos-ai/kb_stream_chat';
const inactivityMs = 30_000;

type AnswerUpdate =
  | { type: 'text'; data: string }
  | { type: 'suggestions'; data: string[] };

export async function* streamAnswer(query: string, sessionId: string, request: AbortController): AsyncGenerator<AnswerUpdate> {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function resetTimeout() {
    clearTimeout(timeout);
    timeout = setTimeout(() => request.abort(new DOMException('Ask AI timed out', 'TimeoutError')), inactivityMs);
  }

  resetTimeout();
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'text/event-stream', 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: sessionId, query }),
      signal: request.signal,
    });
    if (!response.ok || !response.body) throw new Error('Ask AI request failed');

    const decoder = new TextDecoder();
    const reader = response.body
      .pipeThrough(new TransformStream<Uint8Array, string>({
        transform(chunk, controller) {
          resetTimeout();
          controller.enqueue(decoder.decode(chunk, { stream: true }));
        },
        flush(controller) {
          controller.enqueue(decoder.decode());
        },
      }))
      .pipeThrough(new EventSourceParserStream())
      .getReader();

    try {
      for (let result = await reader.read(); !result.done; result = await reader.read()) {
        const { event, data } = result.value;
        if (event === 'error') throw new Error('Ask AI stream failed');
        if (data === '[DONE]') return;
        const update: unknown = JSON.parse(data);
        if (!update || typeof update !== 'object') continue;
        if ('error' in update && update.error) throw new Error('Ask AI stream failed');
        if (!('type' in update) || !('data' in update)) continue;
        if (update.type === 'text' && typeof update.data === 'string') {
          yield { type: 'text', data: update.data };
        } else if (update.type === 'suggestions' && Array.isArray(update.data)) {
          yield { type: 'suggestions', data: update.data.filter((value): value is string => typeof value === 'string') };
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  } finally {
    clearTimeout(timeout);
  }
}
