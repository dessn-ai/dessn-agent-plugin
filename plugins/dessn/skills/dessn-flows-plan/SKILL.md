---
name: dessn-flows-plan
description: Mapping a user flow or journey on the canvas as a flow board, laid out by the library's buildFlow in one call from a plan you write as data (the steps by lane, how each is reached, the arrows) - the steps in order under the page's heading, numbered and captioned, with arrows, notes and where people may get stuck. A step that is a saved Library page or state (reach { state }, its route) is placed as it is, with its saved picture and no browser - four saved pages with layout and arrows in 10–19 s; With no frame yet it makes step 1's on the person's page. Only steps no saved page shows (a click, a typed value, an error) are driven, on a few Chromes at once (14–27 in 16–45 s). Use when the person asks to map out, show or walk through a user flow, journey or storyboard (their main flow), or a feature's happy path with its edge cases, errors and empty states. Also a flow on the board (check its links, fix a step), read by canvas.flowOf and fixed in place. Not for a single page, one of its states, or variants of it.
---

# Flow boards

A flow board shows the product's real pages in the order a person meets them, readable in a minute without the chat.

## The shape

- The main path in one row, left to right, each step a frame of the real app, numbered and captioned.
- Choices a person makes sit above the main row; what the system does (waiting, an error, an empty list, a dead end) sits below, in its step's column.
- Arrows connect the steps, each labelled with what the person does ("Clicks Continue").
- A short note lists where people may get stuck.

## How to build it

1. **Find the steps.** `project.surfaces()` lists the saved screens with their routes and what leads to each, and its first page names the flows the project already proved, with their steps. Write the plan as data first: the steps by lane, how each is reached (a route, or clicks from a route), the arrows.
2. **Place the frames.** Saved screens open at their routes. A state no saved screen shows (a dialog open, a filled form, an error) is reached by its steps (`canvas.explodeStates` with clicks and typing).
3. **Connect and arrange.** `canvas.connect({ from, to, label })` for each arrow, then `canvas.arrangeFlow({ root })` lays the connected journey out in order.

For a longer flow, the flows library places, connects and lays out the whole board from the plan in one call: `const flows = await skills.module('dessn-flows-plan')`, then `flows.buildFlow(plan)`, which reports what it placed and what it couldn't.
4. **Look at the board** at fit and fix what is blank, clipped or overlapping. Reply with the steps placed and any that couldn't be.

A flow already on the board ("fix this flow", a wrong link, a missing step): `canvas.flowOf({ frameId })` reads its frames in arrow order; fix it in place.

Not for a single page or its states (**dessn-design**).
