# What an unmocked request gets

A request no mock answers never reaches a real backend. Over fetch, XHR, `sendBeacon`, `EventSource` and WebSocket it
fails closed at once: a 599 with `x-dessn-unmatched: 1` and the body `DESSN_MOCK_UNMATCHED <METHOD> <url>`, a socket's
error and close 1006, and a row in `mocks({ route })` and the page report (`failClosed`: the host and what to do), so a
599 in a page means a mock is missing, not that the app's server failed. The next step is a mock.

What still goes out, when no mock answers: anything to the page's own origin, and reads (GET, HEAD) of Dessn's assets
hosts and the public hosts in `engine/packages/mocking/src/network-allowlist.json`: code and font CDNs, icon sets, map
tiles, video, flag SDKs' evaluation hosts. A row that went out says why in `allowedBy`.

A customer's preview is report-only for now: a request the list refuses still goes, and its row says so (`reported`,
and the page report's `failClosed` with `reportOnly`); a telemetry write (Segment, Mixpanel, Sentry, PostHog capture…)
is refused all the same. Rows carry a `class` (`auth` for a sign-in write, `analytics`, `thirdParty`, `customerApi`,
`other`), and the page counts them in `refusalsByClass`. A Library that enforces reads no map, video
or flags host and no `network.allow`, and its preview has a CSP header: a reload is not a workaround.

An app whose preview really needs a real read (its own public content API, a tile host of its own) names the host in
dessn.config: `network: { allow: ['api.example.com', '*.tiles.example.com'] }`. Reads only: no write and no socket goes to
a named host. The page's console and ledger (`networkAllow`) say what it names.
