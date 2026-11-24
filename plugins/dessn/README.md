# Dessn

**Install:** https://www.dessn.com/mcp (Claude, ChatGPT, Codex, Cursor, VS Code, any agent; one-click buttons). The Dessn MCP is `https://mcp.dessn.ai/mcp`.

<!-- copy:intro -->
Dessn is the visual layer for designing and building with your agent. It renders your real app from its own code, with mocked data, so every page and its states (empty, error, a step of a flow) can sit side by side on a canvas your team clicks through and comments on. Your agent shows you the product instead of describing it.

• See what's live: put every page of your app on one board, and click through any of them.
• Map entire journeys: lay out a user flow as a board of real screens, labeled arrows and notes your team can comment on.
• See every state: show a page in its empty, error and edge states, from your app's own routes and mock data.
• See what's drifting: audit screens against your app's own components and tokens, with a note pinned where each one drifts.
• Explore without risk: each variation is a copy of a frame, its own running app, side by side with the original.
• Share it: send a fully interactive prototype for user testing or a custom sales demo.
• Bring it home: take a design back to your repository as a git patch.

[Dessn](https://dessn.ai) is a design canvas where every frame is your real app, running live from its own code. This plugin gives your coding agent Dessn's tools (the Dessn MCP, signed in with your Dessn account) and Dessn's design skills.
<!-- /copy:intro -->

## What it brings

- Explore your app's surfaces and the code behind them, and reuse its design system, with file and line.
- Make variations as copies of a frame, each its own running app, side by side on a page.
- Lay out boards, user flows with labelled arrows and diagrams your team can open and comment on.
- Move code between your local checkout and a frame with git, both ways.
- Or ask Dessn's own design agent to make a change for you, and follow its progress.

The skills: `dessn` (start here), `dessn-design`, `dessn-board`, `dessn-audit`, `dessn-design-system`, `dessn-sync` and `dessn-cloud-code`.

An agent on your own computer (Claude Code, Codex, Cursor) edits a frame's code directly and captures a live site as a
frame, and so do claude.ai's and ChatGPT's own connectors. Another cloud agent can ask Dessn's design agent for those.

## Install

Every client, with copy buttons: https://www.dessn.com/mcp

- **Claude Code:** one line installs it and signs in (your browser opens Dessn: press Allow):
  `claude plugin marketplace add https://mcp.dessn.ai/plugins/marketplace.json && claude plugin install dessn@dessn && claude mcp login plugin:dessn:dessn`.
  A Claude Code session that was already open gets it with `/reload-plugins`.
- **Codex:** `codex plugin marketplace add https://mcp.dessn.ai/plugins.git && codex plugin add dessn@dessn`
- **Claude Desktop, claude.ai, Cowork:** this plugin is for Claude Code. In the Claude apps, add Dessn as a connector:
  Plugins › Add › Add custom connector, name Dessn, URL `https://mcp.dessn.ai/mcp` (the button on https://www.dessn.com/mcp
  fills it in). A plugin's own Dessn connector reads "Not added" there and can't sign in.

You need a Dessn account: https://create.dessn.ai (the sign-in your agent opens makes one).

## What it runs and what it reaches

- **Network:** one endpoint, the Dessn MCP at `https://mcp.dessn.ai/mcp`, signed in with OAuth in your browser (PKCE; no
  password or key is stored by the plugin). Nothing else is downloaded or called.
- **Claude Code session note:** `session-fact.sh` prints `session-start.md` (a short description of what Dessn does) once
  per session, at its start or at your first message when Dessn was installed mid-session. It makes no network call and
  writes only an empty marker file per session in the plugin's data folder (removed after 7 days). Codex and Cursor don't
  run it.

<!-- copy:quotes -->
## What teams say

> “The team and I are really loving Dessn. I feel creative again.”
> Abigail, Product Design Lead, Wispr Flow
<!-- /copy:quotes -->

## Support

- Help: service@dessn.ai (https://www.dessn.com/support)
- Privacy policy: https://www.dessn.com/privacy
- Terms: https://www.dessn.com/terms

## License

MIT. See [LICENSE](LICENSE).
