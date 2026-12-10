# Dessn

The Dessn plugin for Claude's plugin directory: the Dessn MCP and Dessn's design skills. Other agents: https://www.dessn.com/mcp.

<!-- copy:intro -->
Dessn is the visual layer for designing and building with your agent. It renders your real app from its own code, with mocked data, so every page and its states (empty, error, a step of a flow) can sit side by side on a canvas your team clicks through and comments on. Your agent shows you the product instead of describing it.

• See what's live: put every page of your app on one board, and click through any of them. On Pro, sync it with prod anytime.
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
- `dessn`: start here.
- `dessn-agents`: What Dessn's agents did on a frame or a page - the runs, who asked, what each changed, and their messages, read in one program.
- `dessn-audit`: Design audits and proposed design-system changes on the canvas, with the product's real pages as evidence - a new colour, grey or colour token across pages, dark mode or theming, type scale, spacing and layout rhythm, component consistency (buttons, inputs, cards), contrast and accessibility, or a general review of polish across pages and window sizes.
- `dessn-board`: Lay out Dessn canvas pages a person can read without the chat, by the board and state rules Dessn's own design agent works by - what goes on a page and where, a page's states and variants side by side, titles, section heads, captions and notes, frames fitted to their content, and a look at the whole page before it is done.
- `dessn-canvas`: Read and picture a Dessn canvas - a page's frames, notes, arrows and comments read in one use_dessn program, a frame's or the whole board's picture, a frame's states and steps, and screen recordings of a frame.
- `dessn-claude-design`: Bring a Claude Design export into Dessn - its files onto a page as frames people open, beside the app's real screens.
- `dessn-cloud-code`: Work with the app's code in Dessn's cloud when there is no local checkout.
- `dessn-comments`: Design comments on a Dessn page - read the open threads, make each change, look, reply as the person's agent and resolve only what is verified, in one program.
- `dessn-design`: Design on the person's Dessn canvas, the way Dessn's own design agent does.
- `dessn-design-system`: The product's own design system as a reference page - colours as the theme groups them, type, spacing and radius, key components, icons, with real values.
- `dessn-errors`: When a Dessn call fails - each error code with what it means and what lifts it, refusals, limits, retries and keys, and what to tell the person.
- `dessn-files`: A Dessn frame's code - read, search and edit it in a use_dessn program (f.files, f.bash, f.git, f.nue), its changes against the repository as git status, a patch, commits or a bundle, a local patch pushed into a frame, routes as frames, config and keys, and a live site's URL as a frame.
- `dessn-flows-plan`: Mapping a user flow or journey on the canvas as a flow board, laid out by the library's buildFlow in one call from a plan you write as data (the steps by lane, how each is reached, the arrows) - the steps in order under the page's heading, numbered and captioned, with arrows, notes and where people may get stuck.
- `dessn-git-sync`: Sync a local clone of the app with Dessn both ways, step by step - push the working tree to a copy of a frame as one patch against the shared commit, put its routes on a board, and bring a frame's change home as a git patch, commits or a bundle.
- `dessn-history`: A frame's version history - what each past agent turn asked for and changed, comparing the frame with an earlier version, restoring an earlier version, and undoing a restore.
- `dessn-implement-frame`: Bring a Dessn frame into this repository - read the frame and its comments, take its change as a git patch, commits or a bundle against the commit it came from, apply it on a branch, make it right for the codebase, and compare with the frame's picture.
- `dessn-legacy`: Legacy Dessn prototype links (/share/ and /chat/) - what they hold, how to read their code and pictures, and how to bring them forward onto a canvas page.
- `dessn-links`: Dessn links - what each create.dessn.ai address names (a project, a page, a frame, a shared or published frame, a legacy prototype), which call takes it, and the links to give the person back.
- `dessn-mock-data`: A Dessn frame's sample data - where it lives (dessn.mocks/ in the frame's code), how a frame reads it, how to change it for one frame or the whole project, and what each change reaches and for whom.
- `dessn-mocks`: Render and exercise the application's real routes and components with Dessn's mocking layer, and supply the data, auth, network, feature flags, consent and stored state they need through dessn.mocks.
- `dessn-os-surfaces`: macOS surfaces of an Electron app, drawn from its real main-process code - menu bar, tray menu or custom tray panel, notifications, dialogs, dock and window chrome - in named app states (scenarios).
- `dessn-project-design-system`: A Dessn project's design system read for a job - the app's own components for a piece of UI with file, line, props and where each is used, its tokens by role, and its patterns, so a change reuses what the app has.
- `dessn-push`: Hand an ask to Dessn's own design agent when the person asks for that agent - what to send it (the ask, references, files), how a run goes for minutes on the person's page, following its status and replies.
- `dessn-real-ui`: Change an existing app's real UI in a Dessn frame - find the screen and the code behind it, write the change in a copy of its frame, check its build and picture, and put it beside the original.
- `dessn-setup`: Set Dessn up with the person - connect their GitHub repository or upload their app's folder, follow the setup until their Library is ready, and put the first frames of their app on a page.
- `dessn-start`: Start here on the Dessn MCP (create.dessn.ai), a design canvas where every frame is the person's real app running live from their own code.
- `dessn-sync`: Move code between the person's local clone of their app and Dessn with git, both ways, through the Dessn MCP.
- `dessn-taste`: Taste for a new design or a bold change on Dessn, where the app's design system decides little - a brief, directions side by side, a visual group at a time, and a look at each picture.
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
- **Commands Dessn may answer:** when you ask to set your app up from its folder or to move a large change, a Dessn tool can answer a command for your agent to run: Dessn's own script that packs the folder (you can read it first), or an upload with `curl` to a link made for your account. The skills may fetch what you ask for from Dessn to a file (a frame's picture, a frame's change as a git patch to apply to your code). Nothing is downloaded to run.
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
