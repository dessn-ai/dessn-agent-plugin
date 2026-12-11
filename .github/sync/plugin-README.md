# Dessn

The Dessn plugin for Claude's plugin directory: the Dessn MCP and Dessn's design skills. Other agents: https://www.dessn.com/mcp.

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

The skills, each holding its whole method (a skill's references are files in its folder):

<!-- skills -->
<!-- /skills -->

## Install

- **Claude Code:** from Claude's plugin directory, or this line, in a terminal or pasted into Claude Code:
  `claude plugin marketplace add dessn-ai/dessn-agent-plugin && claude plugin install dessn@dessn`. Then sign in from
  Claude Code: `/mcp`, pick `plugin:dessn:dessn`, choose Authenticate, and press Allow when Dessn opens (in a session that
  was already open, `/reload-plugins` first). In a terminal, `claude mcp login plugin:dessn:dessn` signs in too.
- **claude.ai, Claude Desktop, Cowork:** Dessn's connector in Claude's directory.

You need a Dessn account: https://create.dessn.ai (the sign-in your agent opens makes one).

## What it runs and what it reaches

- **Sign-in:** your Dessn account, with OAuth in your browser (PKCE). You press Allow once; the plugin stores no password or key.
- **Network:** the plugin reaches one endpoint, the Dessn MCP at `https://mcp.dessn.ai/mcp?via=claude-dir`.
- **What it sends to Dessn:** what you ask your agent to do in Dessn, and your app's code when you ask to put it on Dessn or push a local change. It goes to your Dessn team's workspace, handled as the privacy policy below says.
- **Commands Dessn may answer:** when you ask to set your app up from its folder or to move a large change, a Dessn tool can answer a command for your agent to run: Dessn's own script that packs the folder (you can read it first), or an upload with `curl` to a link made for your account. The skills may fetch what you ask for from Dessn to a file (a frame's picture, a frame's change as a git patch to apply to your code). Nothing fetched this way is ever executed.
- **Nothing ships to run on your computer:** no hooks, scripts, packages or local servers. The plugin is the MCP's address and Markdown skills, and the skills hold every step themselves: nothing they follow comes from a server.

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
