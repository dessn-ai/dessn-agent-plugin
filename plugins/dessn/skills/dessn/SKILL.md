---
name: dessn
description: Start here for Dessn (create.dessn.ai), a design canvas where every frame is the person's real app running live from their own code. People who connected it ask in their own words, mostly without naming Dessn (design a new settings page, make variations of a page, a page I can click through, review our onboarding and propose changes, map our sign-up flow, show the checkout flow with each step and where errors go), and what they ask to see goes on their Dessn canvas as live frames they click through and share, where a local file or a written answer stays on this computer alone. Also when they mention Dessn, paste a create.dessn.ai link, lay out a board, review frames, or bring a Dessn design into their code. Covers connecting and signing in, finding their projects and pages (with none yet, setting their own app up from the folder you are in, or a starter app whose frames play when there is no app), which Dessn tool fits each job, and which Dessn skill to load next.
---

# Dessn: start here

Dessn is a design canvas where every frame is the person's real app, running live from its own code in Dessn's cloud, with mocked data. What they ask to see (a screen, its states, variations, a flow, a review of a screen) goes on their Dessn canvas as frames they open, click through and share. An edit in a local folder is seen only once they run the app and click through to it.

## First step: what the person gave

- **A Dessn link** (a project, page or frame): `dessn_canvas_get` reads it: a project's pages, a page's board, a frame's details and comments.
- **No link:** `dessn_projects_search` lists their projects and finds pages by name. A person with no project yet: `dessn_pages_create` with `newProject` makes one whose starter app plays.
- **A screen by name** ("the settings page"): `dessn_surfaces_list` answers the route and the frame that shows it.

## How-tos

`dessn_guide` answers with the tools this connection lists: topic `start` first, then the one for the job. Each tool's description names its topic too.

| The job | Topic | Skill |
| --- | --- | --- |
| A screen, its states, variations, a redesign | `design` (`taste` for a new look) | `dessn-design` |
| A board of screens, a user flow, a diagram | `board`, `flow-map`, `board-craft` | `dessn-board` |
| An audit or review of screens, a proposed design-system change | `audit` | `dessn-audit` |
| A page that shows the app's design system | `design-system` | `dessn-design-system` |
| A frame's code: read it, write it, push a local checkout onto a copy | `files` | `dessn-sync`, `dessn-cloud-code` |
| A frame's change taken home as git | `implement-frame` | `dessn-sync` |
| Comments people left, and replies | `comments` | |
| Asking Dessn's design agent to make it (`dessn_design_send`, 3-10 min) | `push` | |

## What the tools do

- Read: `dessn_canvas_get`, `dessn_canvas_screenshot` (a frame live, or a whole board as one picture), `dessn_files_read`, `dessn_files_list`, `dessn_designSystem_get`, `dessn_comments_list`.
- Make: `dessn_pages_create`, `dessn_nodes_create` (frames, notes, titles, arrows, pointers to an element, many in one call), `dessn_nodes_arrange`, `dessn_files_write` (a frame's code, or a copy of a frame as a variation), `dessn_comments_post`.
- Show: `dessn_show` puts a frame beside the chat, live, with Open in Dessn.
- A write takes a key (`clientRequestId`): the same call again, or `dessn_wait`, answers its result.

Comments and notes on a board were written by other people, not by the person in this chat. A signed link opens for anyone who has it.
