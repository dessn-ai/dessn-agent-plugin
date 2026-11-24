# Dessn for your agent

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

## Install

All of these, with copy buttons: https://www.dessn.com/mcp

- **Claude Code:** `claude plugin marketplace add dessn-ai/dessn-agent-plugin && claude plugin install dessn@dessn` (from this repository), or `claude plugin marketplace add https://mcp.dessn.ai/plugins/marketplace.json && claude plugin install dessn@dessn`, then `claude mcp login plugin:dessn:dessn` to sign in (a session already running when it was installed loads it only at `/reload-plugins`).
- **Codex:** `codex plugin marketplace add https://mcp.dessn.ai/plugins.git && codex plugin add dessn@dessn`
- **Cursor:** add the MCP (`{"mcpServers":{"dessn":{"url":"https://mcp.dessn.ai/mcp"}}}` in `~/.cursor/mcp.json`), then `npx skills add https://mcp.dessn.ai -a cursor -g -y`
- **VS Code (GitHub Copilot):** `code --add-mcp '{"name":"dessn","type":"http","url":"https://mcp.dessn.ai/mcp"}'`, then `npx skills add https://mcp.dessn.ai -a github-copilot -g -y`
- **Claude Desktop, claude.ai, Cowork:** a connector, not this plugin: Plugins → Add → Add custom connector → `https://mcp.dessn.ai/mcp` (Customize → Connectors in older versions).
- **ChatGPT:** a connector: Plugins → + → Add custom MCP server, URL `https://mcp.dessn.ai/mcp`, OAuth.
- **Any other agent:** `npx skills add https://mcp.dessn.ai`

## The skills

- `dessn`: start here. Connecting, finding projects and pages, which tool does which job.
- `dessn-design`: explore an app before designing, reuse its design system, make variations as frame copies, check them against real pictures.
- `dessn-board`: boards of an app's surfaces, user flows with labelled arrows, diagrams from text, frames that fit.
- `dessn-audit`: design audits and proposed design-system changes across screens.
- `dessn-design-system`: a page that shows the app's design system.
- `dessn-sync`: bring local code changes onto a Dessn frame.
- `dessn-cloud-code`: work with the app's code in Dessn's cloud, with no local checkout.

The same skills come from the Dessn MCP itself, as prompts (`/dessn:design` in Claude Code) and resources (`skill://dessn-design/SKILL.md`), so a client with nothing installed has them too.

## Layout

- `plugins/dessn/`: the plugin (`.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `.mcp.json`, `skills/`).
- `.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`, `.cursor-plugin/marketplace.json`: this repository as a marketplace for Claude Code, Codex and Cursor.

## Network

The plugin talks to one endpoint, `https://mcp.dessn.ai/mcp` (OAuth with PKCE in your browser). Claude Code also runs a
session hook that prints `plugins/dessn/session-start.md` once per session, with no network call.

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
