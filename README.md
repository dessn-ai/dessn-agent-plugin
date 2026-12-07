# Dessn for Claude Code

This repository is the Dessn plugin for Claude Code, as listed in Claude's plugin directory. Other agents and the Claude apps: https://www.dessn.com/mcp.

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

## Install

- **Claude Code:** `claude plugin marketplace add dessn-ai/dessn-agent-plugin && claude plugin install dessn@dessn`, in a terminal or pasted into Claude Code. Then sign in from Claude Code: `/mcp`, pick `plugin:dessn:dessn`, choose Authenticate, and press Allow when Dessn opens (in a session that was already open, `/reload-plugins` first). In a terminal, `claude mcp login plugin:dessn:dessn` signs in too.
- **claude.ai, Claude Desktop, Cowork:** Dessn's connector in Claude's directory, or Plugins › Connectors › Add custom connector › `https://mcp.dessn.ai/mcp?via=claude-dir`.

You need a Dessn account: https://create.dessn.ai (the sign-in your agent opens makes one).

## The skills

- `dessn`: start here. Finding the person's project and pages, and which tool and guide does which job.
- `dessn-design`: a screen, its states and variations, each a copy of the app's own frame whose code is changed.
- `dessn-board`: boards of the app's screens, user flows with labelled arrows, diagrams, findings pointed at an element.
- `dessn-audit`: design audits and proposed design-system changes across screens.
- `dessn-design-system`: a page that shows the app's design system.
- `dessn-sync`: move code between a local checkout and a Dessn frame with git, both ways.
- `dessn-cloud-code`: work with the app's code in Dessn's cloud, with no local checkout.

Each skill names the `dessn_guide` topic that has the whole method; the Dessn MCP answers those with the tools it lists.

## Layout

- `plugins/dessn/`: the plugin (`.claude-plugin/plugin.json`, `.mcp.json`, `skills/`, the session note).
- `.claude-plugin/marketplace.json`: this repository as a Claude Code marketplace.

## Network

The plugin talks to one endpoint, `https://mcp.dessn.ai/mcp?via=claude-dir` (OAuth with PKCE in your browser). Claude Code
also runs a session hook that prints `plugins/dessn/session-start.md` once per session, with no network call.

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
