# Mount and extract real components

Use this workflow when bringing an existing feature into another frame,
page or state. Keep the implementation connected to its original source.
The file paths and React example below illustrate the pattern; discover the
actual exports, framework and contracts in the application before using it.

## Find the feature, not just its primitives

Start with the route or feature that owns the requested experience. Search
source imports, exports and callers as well as saved pages. Follow route
delegates to the implementation they render. A Button or Dialog primitive
is useful, but does not replace an existing invitation form or connection
flow. Check callers to distinguish the current feature from an older route
with a similar name.

Read the complete relevant component and its handlers, using smaller reads
or source line ranges when a result is truncated. You need its props, state,
providers, data calls and action outcomes; the top of a file often contains
only imports. Read related code when these dependencies require it.

Choose the smallest useful boundary:

- If the real route already provides the right layout and providers, render
  it and supply the requested data/state.
- If the feature is exported, import it into a thin entry point that supplies
  its props and existing providers.
- If the UI is embedded in another component, extract it as described below.
- If the requested feature is new, implement it by composing the application's
  existing features and primitives. Preserve behavior outside that change.

## Start from a state the app already renders

Many apps already render their own features in chosen states with their own
providers and data: a fixture or demo world behind a query parameter, a mock
adapter a dev flag turns on, Storybook or Ladle stories, a "kitchen" or
gallery route, test fixtures, MSW handlers, a seeded store. A route that
already shows the real feature in the asked state (or one parameter away from
it) is the real component, with the props, state and providers its owner
passes; nothing needs composing. Look for it before writing an entry point:

- The Library's saved screens: a route with a query string (`?fixtures=1&panel=threads`)
  names the app's own state inputs. The same route with other values, or with
  other parameters the code reads, shows the same real screen in another state.
- The states the Library pictured: `project.states()` lists every route the
  capturer opened with a state parameter, with a route that opens each
  (`picks`), and `project.states({ route })` each case with the words it shows.
  A state pictured once (a thread mid-run behind `&fixtureThreads=working`) is
  there even when no saved screen uses it.
- The code: grep the feature's data layer (adapters, stores, providers, hooks)
  for the parameters and keys it reads (`searchParams.get(`, `URLSearchParams(`,
  `localStorage.getItem(`) and for `fixture`, `seed`, `demo`, `mock`, `story`.
  A seed file's header usually lists its states.
- What the app keeps on reload: a draft, a selection or a setting restored
  from storage is a stored key a frame state can carry.

A whole screen in that state, framed on the one part the ask names (a window
the part's shape over the screen, then `canvas.focus` on the part), is that
part as it really draws. When one piece of the state has no input yet (a
pick only a click makes), add it to the app's own seed (one more parameter
in its fixture file) rather than composing the feature's parts in a new route.

Composing a feature's parts yourself loses what its owner passes them in that
state. W4c composer (12-06): a fixture route built from the thread panel's
parts drew a grey Stop and no "Select elements", where the real panel in a
running turn draws a red Stop and the Select elements key; the app's own
`?fixtures=1&fixtureThreads=working` shows the real panel mid-run, two
messages queued, both keys right.

## Mount an exported feature

A wrapper can supply initial state and context while the feature owns its
UI and behavior. For example, after finding a real RenameDialog with this
contract, a React wrapper can start it open without duplicating its form:

```tsx
import { useState, type ComponentProps } from 'react'
import RenameDialog from '@/components/RenameDialog'

type Props = Omit<ComponentProps<typeof RenameDialog>, 'open' | 'onClose'>

export function RenameFrame(props: Props) {
  const [open, setOpen] = useState(true)
  return <RenameDialog {...props} open={open} onClose={() => setOpen(false)} />
}
```

The caller still supplies the real feature's submit handler and data.
Reuse its hook/controller or extract the relevant handler with the feature;
mock the service it calls. Do not fill required action props with empty
functions merely to make the component render. Keep the existing provider
implementation and supply its expected inputs or mock its nonvisual calls.

Register the entry point using the app's actual routing mechanism. Use the
frame's route to display it. Avoid assuming a mounting file or a framework
API exists just because another project used one.

## Extract UI that is embedded in a page

Extraction is an accepted way to make existing UI reusable. It does not
require permission just because the implementation is inline or unexported.
Respect an explicit read-only or no-refactor instruction when present.

1. Identify the UI boundary and everything it closes over: state, effects,
   validation, handlers, refs, data and context. Read the full relevant body.
2. Move the implementation into a component. Keep internal behavior with it
   where appropriate; expose the owner's existing values and callbacks as
   props when the parent must keep owning them. Use the app's conventions.
3. Replace the original inline implementation with an import and use of the
   extracted component, wired to the same values and actions. The old body
   should no longer be a second implementation.
4. Import that component in the new view. Add only the props, context and
   fixtures needed there. Keep validation, loading, error, success and close
   behavior intact unless the user requested a change.

For example, a delete dialog embedded in a settings page can become
`DeleteMemberDialog`. The settings page passes its existing selection,
pending/error state and delete handler. The new view uses the same dialog
and the real deletion logic backed by a mock mutation. If that logic needs
sharing too, extract the existing hook/controller with it. A second Dialog
tree with the same text and unbound buttons is not the extraction.

Keep this a focused refactor. There is no need to consolidate all similar
dialogs into a new universal abstraction to reuse one of them. Preserve
framework boundaries such as client/server modules and avoid a circular
import from the extracted component back into its route.

## Supply the dependencies and requested state

Inspect what the mounted feature consumes. Existing fixtures may already
satisfy it. For missing data use the data API; for missing behavior, auth,
network, storage or runtime modules, read `references/authoring-contract.md`.
That reference covers exact function overrides and module redirects; keep
visual components, providers and routers real.

For a failure/retry flow, make the existing request fail under a controlled
fixture scenario and succeed on retry. Let the original component handle
that rejection, render its error and invoke its retry action. Do not write
a separate UI state machine merely to display success and failure pages.

When a frame should start in a particular state, make it reproducible from
its route and fixtures. A one-off browser click is lost on reload. Depending
on the actual feature, use an existing initial-state prop, a controlled
wrapper, the real trigger, or fixture initialization of a store/session it
already consumes. The real trigger means the app's own input (a query
parameter it reads, a stored key, a hook's initial value), never a
`mock.setup` script that clicks its controls (`references/chat-replies.md`,
"States come from data and the URL"). An extraction may expose a suitable prop while keeping
the original owner's defaults. Don't reach into React internals or disable
the feature's subsequent state changes to keep a screenshot looking right.

## Preserve reuse when designing new pages and alternatives

Compose existing features into the requested page or layout. Changing their
placement or hierarchy does not require replacing their behavior. If a
feature's presentation needs to change, modify or extend its implementation
within the user's scope; keep unaffected handlers and states connected.

Use fixtures for representative content and coherent entity relationships.
Derive product rules, prices, permissions and validation from the existing
source rather than inventing them as display copy. Variations should differ
along the requested design dimensions while preserving the applicable
feature contracts.

## Verify source reuse and behavior

Check which route/component the new entry point actually executes. After an
extraction, check that the original owner uses that same implementation and
still behaves correctly. Then render the new view and exercise the relevant
actions; a visual match alone cannot establish reuse.

Use a fresh load of the frame's actual route to verify its initial state,
then test the interactions affected by your work. Confirm closing and
reopening still work, validation is retained, and actions update the data
that the UI consumes where those behaviors apply. Inspect current errors
and report remaining limitations. Fix the specific mounting dependency if
it fails rather than substituting a simpler feature.
