---
name: dessn-setup
description: Set Dessn up with the person - connect their GitHub repository or upload their app's folder, follow the setup until their Library is ready, and put the first frames of their app on a page. In Dessn, use when the person has no project yet, asks to connect a repo or their code to Dessn, add their app, or set Dessn up.
---

# Set Dessn up with the user

Dessn turns their app's code into a Design library: its code comes from the folder you are in or a GitHub repository of theirs, they Create, and setup builds it: once it starts, `setup.progress.estimate` is how long for this app, the number their page shows (before that, no estimate for this app yet: a general 5 to 15 minutes, up to an hour for a big app). You drive that onboarding for them while they watch the stage (`stage.url`, Dessn's onboarding page). Pressing needs `dessn:setup` (`dessn:agent` includes it).

## Running on their computer? Their folder, from their browser

An agent on the person's own computer sits in their code: offer to put this app on Dessn first, and GitHub as the other way. A person who asked for a design of their app is asking for this setup. A prototype built only as local files is not on Dessn and the person won't see it there: unless they said to edit their code here, ask them in one line before building anything locally, e.g. "Put this app on Dessn so you can see and click it there?"

The person uploads the folder themselves: on their onboarding page (`stage.url`, or https://create.dessn.ai) they press "Upload a folder" and pick this app's folder (the browser leaves out what git ignores, node_modules, build output, .env files and private keys). Tell them which folder (its full path), then follow their page with `dessn_onboarding_get` and `dessn_onboarding_wait`; when it shows Configure, check it with them, then `create`. If setup stops on code the upload lacks, `setup.progress.missing` names the files; a new upload goes by "Upload the folder again" on the stage, the person's press.

## `dessn_onboarding_get`: start here

Where the user stands and the one thing to do next: `state` (the page's step), `phase` (sign-in, provider, connect, repo, configure, setup, ready), `next` (`{ who, what, action?, choices?, url?, pointAt? }`), `stage` (`{ url, open }`), and once made `project`, `setup` (`{ id, status, milestone, milestones, progress }`) and `library` (`{ url }`), plus `page` (what the page shows: the repositories, the plan). Follow `next`: `who: "agent"` means you do `next.action` with `dessn_onboarding_do`. With no page open (`stage.open` false), `next` asks the person to open `stage.url` and sign in as the account you act for. Setup runs on Dessn's side without the page.

## Person steps

When `next.who` is `"person"`, tell the person `next.what` in your words, show them `next.url` or `stage.url`, then call `dessn_onboarding_wait({ until: "person-done" })`. Never try to do their step for them: only their own click opens GitHub's window or the browser's folder picker.

## `dessn_onboarding_do`: press one of the page's own buttons

On their open page, as their click would: they watch it happen, and the page says "<your name> is setting this up". `action` and its fields:

- `pickRepo { repo: "owner/name" }`, `search { query }`, `chooseAccount { account }`, `chooseApp { app }`, `confirmApp { app }`, `setProjectName { name }`, `chooseTeam { team, name? }` (`team: "new"` for a new team)
- `create` (`examples: "none"`: no example pages), `openExisting`, `setUpAnotherCopy`, `setUpAnotherProject { team? }` (a new project beside theirs: "Set up another project", its team kept for Create), `resumeSetup` (a stopped card's Set up again or Resume setup), `retrySetup` (Retry, on a setup interrupted on Dessn's side), `back`, `refresh` (after they changed access on GitHub), `enterDessn` (once ready)
- `chooseExamples { useCases: [{ title, prompt, why? }] }` (while setup runs: the one example prototype Dessn makes for the person, from what they are working on; a rebrand is one brand direction, a sales demo one polished demo flow). A kind of work `next.choices` lists may stand for one, by its name: `Making my design look more polished` (the screen people see most, three more polished takes beside today's, the brand kept), `Making my design more consistent` (their key screens side by side, where they drift, and the fixes), `Rebranding` (their home screen and 2–3 most visited screens in one new brand direction), `Improving a user flow` (a key flow's main path, improved), `Building sales demos` (a polished demo flow of their core feature, happy path, realistic data), `Building a new feature`, `Redesigning a client’s site` (a new feature in their real screens). Your own `{ title, prompt }` from what you know of their work makes a better example than a kind.
- `askPerson { about }`: hand a step to the person on the stage: `"priorities"` when you don't know what they're working on, `"choose-repo"`, `"repo-access"`
- `connectGitHub`: person-only; it presses nothing and returns `did: "waiting"` with `next` for the person.

Returns `{ did, next }` plus the page's new state. A field the action doesn't take is refused before anything is pressed (`invalid_argument`, reason `UNKNOWN_FIELD`), with what it was probably for and the call to send instead (`nextCall`, `details.fix`). The page refuses what its screen doesn't offer now, in words (`conflict`: read with `dessn_onboarding_get`, then act); while the person has taken over the page, every press is refused (`conflict`, reason `taken_over`: wait until `"handed-back"`). No page open: `unavailable` `NO_TAB`, with `details.next` asking the person to open `stage.url`. `clientRequestId` is required: a new one per press; the same id with the same arguments returns the first result (`deduplicated: true`) and presses nothing again; with other arguments it fails.

## `dessn_onboarding_wait`

Waits until the user finishes their step or setup reaches a milestone, then answers as `dessn_onboarding_get` does (with `waited { seconds, until, held }`). `until`: `"person-done"` (`next.who` is `"agent"` again; also when their page opens), `"stage-open"`, `"changed"` (anything moved: for the short in-between states), `"handed-back"`, `"ready"` (their Design library is ready: wait on this before opening it), or a setup milestone (`started`, `sandbox-ready`, `app-running`, `surfaces-placed`, `checkpoint`, `pictures`, `finishing`). A milestone wait also ends when setup stops (`setup.status: "stopped"`: act on it). A setup milestone is held up to 4 minutes (`timeoutS` shortens it), the other waits up to 25 s. When the person asks you to tell them when their Library is ready, wait with `until: "ready"`: in Claude Code it goes on in the background and you hear when it ends; elsewhere call it again until it holds, then give them `library.url`. At Ready the answer can carry `firstAsk` (`{ ask, page, url }`): the first thing to do for them, made from their app, which their page tells them you're on: do it then (`next` says so). At the bound it answers the current state with `held: false`, never an error, and `still`: whose move it is and what it is, in words, with `pollAfterSeconds`. Relay `still` to the person when it is their move (they may not have seen the stage ask), then call it again. Tell the person where setup is between waits.

## Keys and env

A frame's browser keys go in `dessn.config.ts` `env` (the frame's compiler restarts to take them, and the write's `restart` says when it has); a private value the server keeps goes in the project's environment, which the person gives Dessn themselves, never in a frame's code. Skill **dessn-files**, "Config, env and keys".

What else a frame's build needs from the app goes in `dessn.config`'s declarative keys too (`alias`, `define`, `shims`, `routes`, …). Dessn runs that config in the project's own process, apart from its compiler: a plugin whose `apply(compiler)` taps hooks, a loader reading `this._compiler`, or a require of `/opt/engine/packages/*` has nothing to reach there (`/opt/engine/node_modules` is readable).

## Design while setup runs: `until: "route"`

When the person asked for a design of a screen of their app, you don't have to wait for Ready: `dessn_onboarding_wait({ until: "route", route: "/dashboard/links" })` (the screen's path, as their app serves it) answers as soon as a frame of that screen can be copied, which is setup's first save of it, before Ready: the wait tells setup which screen it is, and setup saves that screen by itself once it shows itself. Its `route` says `{ copyable, placed, surface: { id, name, route }, version }`, and `next` the copy to make on a page of the project: one `use_dessn` program on that page puts it there (`canvas.createFrame({ title, from: surface.source, route })`, the surface as `project.surfaces({ query: route })` answers it), copies it (`canvas.createFrame({ frame, copy: true })`) and writes the design into the copy, in one call (skill **dessn-files**). A copy forks that saved version, so it stays right after Ready; the screens setup is still filling join a later save. It ends at Ready too (with the nearest screens when none is at that route) and when setup stops. The person can open the project's pages only once setup is Ready (before that their links show the setup page): design meanwhile, then wait for `"ready"` and tell them both.

The onboarding tools are tools of their own, not in programs: they work before the project has a page for a program to run on, and they press the person's own setup page's buttons as the person.
