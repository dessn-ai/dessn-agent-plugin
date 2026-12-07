# Chat and assistant replies

A chat page works in the preview when a send appends the question, a
plausible reply streams in through the app's own parser, and a seeded
conversation comes from data and the route. The shapes below are the AI
SDK's (`useChat`); for another protocol, read the app's parser and keep the
same structure.

## Read the contract first

- **Boundary:** the transport's `api` (`new DefaultChatTransport({ api })`,
  or `useChat({ api })` in older apps); `/api/chat` by default.
- **Request:** a JSON body with `id` (the chat), `messages` (each with
  `parts`, text in `{ type: 'text', text }`) and whatever `body` the send
  adds (a model, selected tools or sources, attachments). A reply that
  ignores those extras makes the picker look broken.
- **Response:** what the real route returns. `toUIMessageStreamResponse()`
  is the UI message stream below; `toTextStreamResponse()` is plain text
  chunks (the client sets `TextStreamChatTransport` or
  `streamProtocol: 'text'`).
- **Where the thread lives:** only in the hook (no history), or persisted (a
  history list, `/chat/:id` pages that load messages). Persisted threads get
  collections; hook-only threads get the seed below.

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

- Replies are rows (`replies` in the data file, such as
  `{ id: 'default', keywords: [], tool: null, text: '…' }`): one per
  suggested prompt the empty state offers, one per selectable tool or
  source, and a `default`. Write them in the product's language and domain,
  never lorem ipsum.
- A tool part needs a `toolName` the UI renders. Tools the app loads at
  runtime (MCP) are dynamic: add `dynamic: true` to both tool chunks.
- The route decides the paths and shapes: `/api/history`, `?id=` and the row
  fields above are placeholders for what the app's own code calls and reads.
- No timers in the stream: the engine and the capturer wait on the network.

## A conversation as a frame

- **Persisted threads:** seed `chats` and `messages` rows and route the
  frame to the thread (`/chat/chat-q3-review`). The app's own load reads
  them, and a send there appends to the same rows.
- **Hook-only threads:** pass the seed as the hook's initial `messages` from
  a module redirect chosen by a query parameter. The real hook keeps sending
  and streaming, so a send on the seeded thread appends and gets the reply.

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

Type diagnostics may flag the `<real:…>` imports; the engine resolves them,
so don't spend edits on it.

## States come from data and the URL

A theme, a selected source, an open panel or a filled composer is a state
the route selects: a query parameter the mocks read, a stored key seeded in
`mock.setup` (`localStorage.setItem('theme', 'dark')` for `?theme=dark`), a
row, or a hook's initial value as above. Never reach one by driving the
product's controls from `mock.setup` (finding a button by its label,
`.click()`, a `MutationObserver` waiting for the next step): it runs again
on every mock reinstall and hot update and undoes the state it reached,
watches every DOM change until its last step matches, which can leave the
page unresponsive, and breaks when a label or the locale changes. A state
with no data, storage or URL input (a popover only a click opens) stays a
click the designer makes on the page's frame. If it must be its own
frame, make the smallest product edit that reads a query parameter, and
name it.

What that costs, from the customer runs of 10-25 and 10-26: a frame for a
dialog, panel or page that a component keeps in its own state needs the
product's own file edited (2 to 13 files a run in six runs, so panels and
dialogs open from a parameter; 3 on a static page); a Library thread has no
state tokens (`page.stateSnapshot` is a design thread's), so no seam outside the product reaches a `useState`. The state can
sit outside the component more often than it looks: a hook or store module
the component imports (redirect that module with `mock.module` and
`<real:...>`, `authoring-contract.md`, "Module redirects"), a stored key the
component reads on mount, a parameter the router already parses. Play reaches
a state a click opens, on any frame. When an edit is the way, it is on
Dessn's branch of the repository; setup.finish counts the files the version
edits against the import (`versionEnds`) and files the list for staff.
