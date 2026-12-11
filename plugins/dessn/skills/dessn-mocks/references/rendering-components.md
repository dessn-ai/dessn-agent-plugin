# Mount and extract real components

Bringing an existing feature into another frame, page or state, connected to
its source. The example is a pattern: find the app's real exports and contracts.

## Find the feature, not just its primitives

Start from the route or feature that owns the experience: search imports, exports,
callers and saved pages, and follow route delegates. A Button or Dialog primitive
doesn't replace an existing invitation form or flow; callers tell the
current feature from an older, similarly named route. Read the whole component
and handlers (line ranges when truncated; a file's top is often only imports):
props, state, providers, data calls, action outcomes, and code they need.

Choose the smallest useful boundary:

- The real route has the layout and providers: render it with the data/state.
- The feature is exported: import it into a thin entry point with its props and
  existing providers.
- The UI is embedded in another component: extract it (below).
- The feature is new: compose the app's features and primitives, keeping behavior
  outside the change.

## Start from a state the app already renders

Apps often render their features in states already: a fixture or demo world
behind a query parameter, a mock adapter behind a dev flag, Storybook or Ladle
stories, a "kitchen" or gallery route, test fixtures, MSW handlers, a seeded
store. A route showing the feature in the asked state (or one parameter away)
needs nothing composed. Look first:

- Saved screens: a query string (`?fixtures=1&panel=threads`) names the app's
  state inputs; other values or parameters the code reads give other states.
- `project.states()` lists every route the capturer opened with a state parameter
  and a route opening each (`picks`); `project.states({ route })` each case with
  its words, including states no saved screen uses (`&fixtureThreads=working`).
- The code: grep the feature's adapters, stores, providers and hooks for
  `searchParams.get(`, `URLSearchParams(`, `localStorage.getItem(`, `fixture`,
  `seed`, `demo`, `mock`, `story`. A seed file's header often lists its states.
- A draft, selection or setting restored on reload is a stored key a frame state
  can carry.

Frame the whole screen in that state on the asked part (a window its shape, then
`canvas.focus`). A piece with no input yet (a pick only a click makes) goes into
the app's own seed (one more fixture parameter), not a route of composed parts,
which lose what the owner passes (composed thread-panel parts drew a grey Stop
and no "Select elements"; `?fixtures=1&fixtureThreads=working` drew the real
mid-run panel, red Stop, two queued messages).

## Mount an exported feature

A wrapper supplies initial state and context; the feature owns its UI and
behavior. A real RenameDialog with this contract starts open without a copied form:

```tsx
import { useState, type ComponentProps } from 'react'
import RenameDialog from '@/components/RenameDialog'

type Props = Omit<ComponentProps<typeof RenameDialog>, 'open' | 'onClose'>

export function RenameFrame(props: Props) {
  const [open, setOpen] = useState(true)
  return <RenameDialog {...props} open={open} onClose={() => setOpen(false)} />
}
```

Supply the real submit handler and data (its hook/controller, or the handler
extracted with it) and mock the service it calls; no empty action props. Keep existing providers and
supply their inputs or mock their nonvisual calls. Register the entry point with the
app's own routing, shown through the frame's route.

## Extract UI that is embedded in a page

Extracting inline or unexported UI needs no permission, unless told read-only or
no refactor.

1. Find the boundary and all it closes over (state, effects, validation,
   handlers, refs, data, context); read the full body.
2. Move it into a component in the app's conventions; what the parent must keep
   owning becomes props.
3. Replace the inline original with it, wired to the same values and actions: no
   second implementation.
4. Import it in the new view with only the props, context and fixtures needed,
   keeping validation, loading, error, success and close behavior.

A settings page's inline delete dialog becomes `DeleteMemberDialog`: the page
passes its selection, pending/error state and delete handler; the new view uses
the same dialog and real logic over a mock mutation (extract the hook/controller
too if needed). A second Dialog tree with unbound buttons is not extraction. Stay
focused (no universal dialog abstraction), keep client/server module boundaries,
and avoid an import cycle back into the route.

## Supply the dependencies and requested state

Existing fixtures may cover what it consumes. Missing data: the data API; missing
behavior, auth, network, storage or runtime modules: `references/authoring-contract.md`
(function overrides, module redirects). Keep visual components, providers and
routers real. For failure/retry, make the real request fail under a fixture
scenario and succeed on retry, so the original renders its error and retries; no
separate UI state machine.

A frame's starting state must come from its route and fixtures (a click is lost
on reload): an initial-state prop, a controlled wrapper, the real trigger, or
fixtures for a store/session it reads. The real trigger is the app's own input (a
query parameter, a stored key, a hook's initial value), never a `mock.setup`
script clicking controls (`references/chat-replies.md`, "States come from data
and the URL"). An extraction may expose a prop, keeping the owner's defaults.
Don't reach into React internals or freeze state for a screenshot.

## Preserve reuse when designing new pages and alternatives

Compose existing features; moving one keeps its behavior. Change presentation by
modifying or extending it in scope. Product rules, prices, permissions and validation come from
the source, not invented copy; fixtures give coherent content. Variations differ
along the asked dimensions and keep the contracts.

## Verify source reuse and behavior

Check which route/component the entry point runs and, after an extraction, that
the owner uses it and still works; a visual match doesn't prove reuse. On a fresh
load of the frame's route check the initial state, then closing and reopening,
validation, actions updating the data the UI reads. Report errors and limits. When mounting fails, fix that dependency; don't substitute a simpler feature.
