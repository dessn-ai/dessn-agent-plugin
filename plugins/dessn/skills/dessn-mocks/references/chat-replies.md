# Chat and assistant replies

## Read the contract first

- Boundary: the transport's `api` (`DefaultChatTransport`, older `useChat`), default `/api/chat`.
- Request: `id`, `messages` (text parts) and `body` extras (model, tools, sources, attachments): honour them.
- Response: the real route's: `toUIMessageStreamResponse()` below; `toTextStreamResponse()` for
  `TextStreamChatTransport` or `streamProtocol: 'text'`; another protocol, what its parser reads.

## The streamed reply

```ts
// dessn.mocks/chat.mock.ts
import { defineMock, mock } from '@dessn/mocking'
import { chats, messages, replies } from './data/chat.data.mock'

const stream = (chunks: object[]) => new Response(new ReadableStream({ start(c) {
  const bytes = new TextEncoder()
  for (const chunk of chunks) c.enqueue(bytes.encode(`data: ${JSON.stringify(chunk)}\n\n`))
  c.enqueue(bytes.encode('data: [DONE]\n\n'))
  c.close()
} }), { headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' } })

export default defineMock({ behaviors: [
  mock.post('*/api/chat', ({ options }) => {
    const { id, messages: sent = [], tools = [] } = JSON.parse(String(options?.body ?? '{}'))
    const question = sent.at(-1)
    const text = question?.parts?.find((p: { type: string }) => p.type === 'text')?.text ?? ''
    const reply = replies.all().find((r) => tools.includes(r.tool) || r.keywords.some((k) => text.toLowerCase().includes(k)))
      ?? replies.get('default')!
    const answerId = `msg-${Date.now()}`
    const at = new Date().toISOString()
    // Persisted threads only: write what the history list and /chat/:id read.
    chats.upsert(id, { id, title: text.slice(0, 60), updatedAt: at }, { updatedAt: at })
    messages.insert({ ...question, chatId: id, createdAt: at })
    messages.insert({ id: answerId, chatId: id, role: 'assistant', parts: [{ type: 'text', text: reply.text }], createdAt: at })
    return stream([
      { type: 'start', messageId: answerId },
      { type: 'start-step' },
      ...(reply.tool ? [
        { type: 'tool-input-available', toolCallId: `${answerId}-tool`, toolName: reply.tool, input: reply.input },
        { type: 'tool-output-available', toolCallId: `${answerId}-tool`, output: reply.output },
      ] : []),
      { type: 'text-start', id: 'text-1' },
      ...reply.text.split(/(?<= )/u).map((delta: string) => ({ type: 'text-delta', id: 'text-1', delta })),
      { type: 'text-end', id: 'text-1' },
      { type: 'finish-step' },
      { type: 'finish' },
    ])
  }),
  mock.get('*/api/history', () => chats.all().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))),
  mock.delete('*/api/chat', ({ url }) => {
    const id = new URL(url, location.href).searchParams.get('id')!
    for (const m of messages.where({ chatId: id })) messages.remove(m.id)
    return { ok: chats.remove(id) }
  }),
] })
```

- `replies`: a row per suggested prompt, tool or source, plus `default`, in the product's words.
- A tool part needs a `toolName` the UI renders; runtime (MCP) tools add `dynamic: true` to both tool chunks.
- Paths and fields stand for the app's. No timers: the capturer waits on the network.

## A conversation as a frame

- Persisted (history list, `/chat/:id`): seed `chats` and `messages`, open `/chat/chat-q3-review`.
- Hook-only: the redirect below seeds `messages` from `?thread=`; the real hook still streams.

```ts
// dessn.mocks/use-chat.mock.ts: adding it needs one engine restart
import { mock } from '@dessn/mocking'
import { useChat as realUseChat } from '<real:@ai-sdk/react>'
import { threads } from './data/chat.data.mock'
export * from '<real:@ai-sdk/react>'

export const useChat: typeof realUseChat = (options) => {
  const thread = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('thread')
  const seed = thread ? threads.get(thread)?.messages : undefined
  return realUseChat(seed ? { ...options, messages: seed } : options)
}
mock.module('@ai-sdk/react', { useChat }, { strategy: 'replace' })
```

Ignore type errors on `<real:…>`.

## States come from data and the URL

A theme, source, open panel or filled composer comes from a query parameter, a `mock.setup` key
(`localStorage.setItem('theme', 'dark')`), a row or a hook's initial value, never clicks
in `mock.setup` (`.click()`, `MutationObserver`): it reruns on each reinstall and hot update, undoing
itself, and can hang the page. A click-only state stays a click in Play, or a small product edit reading a query
parameter gives it a frame.

Component state takes product edits (no state tokens in a Library thread: `page.stateSnapshot` is
design-only). Look first for an imported hook or store (`mock.module` with `<real:...>`, authoring-contract.md
"Module redirects"), a key read on mount, a router parameter. Edits go on Dessn's branch (in `versionEnds`).
