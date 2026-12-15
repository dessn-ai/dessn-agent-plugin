---
name: dessn-implement-frame
description: Bring a Dessn frame into this repository - read the frame and its comments, take its change as a patch, commits or a bundle against the commit it came from, apply it on a branch, make it right for the codebase, and compare with the frame's picture. In Dessn, use when a Dessn frame or page link comes to be built, implemented or merged here, such as implement this frame, build this design, bring this prototype into the repo.
---

# Implement a Dessn frame in this repository

A frame runs the person's own code on a copy of this repository: its change is a patch against the commit its code came from. Bring it in as it came, then make it right for this codebase on top.

1. **Read the frame in one program**, with the frame's link as the page (no link: ask for it). Read its title and route, its open comments (`canvas.comments`), its picture (`canvas.screenshot`) and its change (`(await canvas.frame(id)).files.diff()`), which answers the patch, the base commit, a branch name and what changed. A long patch comes in parts; the answer says how to read the rest.
2. **Save the patch exactly as it came** with your file tool, and check it against the checksum the answer gives.
3. **Apply it on a new branch** at the base commit (named as the answer suggests), and commit it as the frame's change.
4. **Make it this codebase's change.** The frame shows what to build, drawn from one screen in one state with sample data; this codebase decides how. In commits on top of the frame's, write it with this codebase's tokens, translation keys and existing components, change a component other screens use only through an option that is off by default (unless the change is meant for every screen), keep every validation, control and state the frame doesn't show (or ask before one goes), add or update its tests, and run the lint, format, type and test commands its CI runs until they pass or fail only as they did before. Mock data, preview wiring and Dessn's own preview files never ship: build the data the codebase's real way, and ask before building a backend change the design depends on.
5. **Verify.** Open the route in the running app, compare it with the frame's picture, and reach the screen's other states by hand to see they still work.
6. **Report** the frame link, the branch and its commits, each check you ran and its result, what you changed on top, and whether it matches the picture. Reply on the comments it answers; don't resolve them for a local change.

If the frame changed nothing worth taking, say so rather than inventing code.
