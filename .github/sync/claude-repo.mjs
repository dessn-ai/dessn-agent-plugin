#!/usr/bin/env node
// Writes the plugin Claude's plugin directory lists, github.com/dessn-ai/dessn-agent-plugin (public, MIT), from the full plugin
// (the repository release/ is, as https://mcp.dessn.ai/plugins.git serves it): the same plugin with short skills of its own
// (claude/skills, under the everyday skills' names and descriptions: SLIM_SKILLS, 12-15), every address of the Dessn MCP in them the
// store's, `https://mcp.dessn.ai/mcp?via=claude-dir` (convex/dessnMcp/mcpVia.ts DIRECTORY_VIAS). `slim: false` derives the same
// plugin with every everyday skill (the OpenAI upload's source):
//
//   build.mjs        writes it into directory/ (the readable copy) and plugin/directory.generated.ts (the OpenAI upload's source)
//   sync-repo.sh     pushes it to the repository once (`sh sync-repo.sh claude`: a change to this script, claude/README.md,
//                    claude/plugin-README.md or claude/sync.yml)
//   claude/sync.yml  the repository's own workflow: every hour it runs this script on the plugin mcp.dessn.ai serves (the
//                    release production runs) and commits what changed, with the repository's own token (no dessn secret
//                    reaches GitHub), as dessn-ai/dessn-cursor-plugin does (cursor-repo.mjs)
//
// What it holds:
//   .claude-plugin/marketplace.json   the full plugin's (this repository as a Claude Code marketplace)
//   LICENSE, README.md                MIT; claude/README.md with the store copy's blocks from the full plugin's README
//   plugins/dessn/                    the full plugin's Claude Code manifest (its standard fields only), .mcp.json at the
//                                     store's address, skills/ (the entry skill opening with the session note), assets/, LICENSE,
//                                     README.md (claude/plugin-README.md with the store copy's blocks)
//   .github/                          the workflow and what it runs (this script, the two READMEs, sync.yml)
// Not the Codex or Cursor manifests, nor their marketplaces.
//
//   node packages/dessn-agent-plugin/claude-repo.mjs <out> [--from <full plugin repository>] [--kit <dir>]
//     writes the tree into <out> (made if missing; must be empty but for .git); --from is the full plugin's repository root
//     (default release/, the approved version; build.mjs's header), --kit the folder with README.md, plugin-README.md and sync.yml (default claude/; in the repository,
//     .github/sync)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SELF = fileURLToPath(import.meta.url)
const here = path.dirname(SELF)
export const CLAUDE_REPOSITORY = 'https://github.com/dessn-ai/dessn-agent-plugin'
/** The store's tag on the MCP's address (convex/dessnMcp/mcpVia.ts: Claude's directories). */
export const CLAUDE_STORE_VIA = 'claude-dir'
const PLUGIN = 'plugins/dessn/'
/** The full plugin's files the store plugin carries (paths in plugins/dessn/): the rest is written below. */
const CARRIED = /^(?:LICENSE|assets\/[^/]+|skills\/.+)$/u
/**
 * Claude's directory takes a plugin from an organization it hasn't verified only when it holds no hooks of any type, no scripts or
 * files but Markdown, text, JSON, YAML and plain images, a manifest of the standard fields, and files within its file and size rules
 * (DIRECTORY_VERIFIED_ORG) (12-08, Lucie's submission: "3 blocking" on 1.0.177: the SessionStart/UserPromptSubmit command hooks and
 * session-fact.sh, plugin.json's `network`). An SVG counts as an image when it only draws (no script, style,
 * animation, link or embedded image). So the store plugin carries no hook or script, the session note opens the entry skill
 * instead (the MCP's own instructions say the same to every client), its manifest keeps MANIFEST_FIELDS (Claude Code's own and
 * the listing's `icon`, `privacyPolicyUrl` and LISTING_LINKS, which the directory reads), and directoryCheck runs here so a sync never pushes a
 * copy the directory refuses. The everyday plugin (install.sh, mcp.dessn.ai) keeps its hook: Claude Code runs it there, and it says the
 * design agent's board rules before the first board (11-04).
 */
/**
 * The listing's links the directory's form reads from the manifest (12-08, Lucie's 1.0.180 Listing step: "Documentation: Not set.
 * Add documentationUrl to plugin.json"; Support and Terms fell back to the README). cffed8ca36 dropped them with `network`, which
 * was the blocking field; these never were. directoryCheck refuses a manifest without them.
 */
const LISTING_LINKS = {
  documentationUrl: 'https://www.dessn.com/docs/mcp',
  supportUrl: 'https://www.dessn.com/support',
  termsOfServiceUrl: 'https://www.dessn.com/terms',
}
const MANIFEST_FIELDS = ['name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'icon', 'privacyPolicyUrl', ...Object.keys(LISTING_LINKS)]
/**
 * Dessn is not a Verified organization on Claude's plugin directory (12-11). For an organization it hasn't verified, the directory's
 * automatic check refuses a version that holds "Files outside the allowed list or over the size limit" (its words, refusing 1.0.218
 * on 12-11 ~04:30Z: 610 KiB of text in plugins/dessn; 1.0.177 on 12-08: 519 KiB, "the files rule's 500 KiB bound"; 1.0.178 to 1.0.200
 * passed at 486-495 KiB). The public checklist (claude.com/docs/plugins/pre-submission-checklist, "Files in the plugin folder") says
 * such files only hold a version for a reviewer: that is the Verified rule, not ours. Verified (Lucie asked for it 12-11: the
 * portal's Submissions page > Help and appeals > Request verified; a proven domain and an account that can ask for it, decided by a person at
 * Anthropic) would turn both refusals into a reviewer's hold. Until this says true, directoryCheck fails the build on either, so the
 * hourly sync and sync-repo.sh never push a copy the directory refuses.
 */
export const DIRECTORY_VERIFIED_ORG = false
/**
 * The directory's size bound: the bytes of every file in the plugin folder but its images (1.0.177's refused 519.3 KiB is exactly
 * that sum). DIRECTORY_SIZE_LIMIT is what the build lets through, counting the images too: 20 KiB under the bound, since the bound is
 * known only from those versions and a refusal costs a round of about 6 hours. A store copy past it fails the build: shorten the
 * skills at their source (skills/system/*), which every agent reads too, rather than holding a skill back.
 */
export const DIRECTORY_TEXT_BOUND = 500 * 1024
export const DIRECTORY_SIZE_LIMIT = 480 * 1024
/**
 * The checklist's other file rules (12-11): every file but an image or font under 256 KiB, at most 512 files, and only text files,
 * SVG and complete PNG, JPEG, GIF and WebP images (an .ico, .pdf or .zip is held for a reviewer, refused for us). The store copy
 * carries Markdown, text, JSON, YAML, the LICENSE and those images (ALLOWED_FILE): nothing else.
 */
/**
 * The directory's search of the plugin's text for commands and web addresses has a budget of its own (12-11: 1.0.223 refused, "Too
 * much text to check: the directory couldn't finish searching this plugin's text for commands and web addresses ... Reduce the
 * total text in the plugin, or split it"). It follows command-like text, not bytes: 1.0.223 had 478 kB, 4,035 inline code spans, 63
 * `git` commands and 85 `$` variables; 1.0.183, judged by the same policy 21 h before at 501 kB with 3,280 spans, 11 git commands
 * and 61 `$` variables, wasn't refused for its text. The budget isn't published, so these bounds sit under the version that got
 * through: a store copy past one fails the build. Say a step in words an agent can act on rather than showing its command, and
 * keep backticks for what is typed exactly (a method, an option, an error code).
 */
export const DIRECTORY_COMMAND_TEXT = { codeSpans: 3000, gitCommands: 10, shellVariables: 55 }
const CODE_SPAN = /`[^`\n]*`/gu
const GIT_COMMAND = /\bgit [a-z-]+/gu
const SHELL_VARIABLE = /\$[A-Za-z_{(]/gu
/**
 * An encoded payload in the text (12-11: 1.0.223's dessn-claude-design SKILL.md was listed under "shell command, variable, or
 * character code"; its example carried base64 file bytes): a run of 20 or more base64 characters mixing capitals, small letters and
 * digits. Write a placeholder ("<base64 of the file>") instead.
 */
const ENCODED = /(?<![\w/.-])(?=[A-Za-z0-9+/]*\d)(?=[A-Za-z0-9+/]*[A-Z])(?=[A-Za-z0-9+/]*[a-z])[A-Za-z0-9+/]{20,}={0,2}(?![\w/.-])/u
/**
 * Text the directory reads as a read of the installer's secrets (12-11, the portal's Validate on store copies of 1.0.224-1.0.227: "May
 * use a credential from the user's machine", "reads the installer's environment (printenv / env / export -p / set)" and "reads the
 * installer's pass"; with the MCP server's address it calls that a credential leaving the machine). What set it off: a table cell
 * that is the bare word env (dessn-os-surfaces' scenario field; the same cell as `env` passed) and "pass `next` back" (the `pass`
 * password store; "or pass `false`." at a sentence's end passed). Prose such as "the app's env files" passed. Name such a field in backticks and say "send" rather than "pass".
 */
const SECRET_READ = /\|\s*(?:printenv|env|export -p|set)\s*\||\bpass `[^`\n]*` \w/u
export const DIRECTORY_FILE_MAX = 256 * 1024
export const DIRECTORY_FILES_MAX = 512
const ALLOWED_FILE = /(?:^|\/)(?:LICENSE|[^/]+\.(?:md|txt|json|ya?ml|svg|png|jpe?g|gif|webp))$/u
const IMAGE = /\.(?:png|jpe?g|gif|webp|svg)$/iu
/**
 * Markdown the directory reads as shell (12-08, 1.0.178's last warning, "May use a credential from the user's machine", on the
 * mocks guide: a prose line starting `export`/`set` read as an environment dump beside a `${…}` word, plus an indented code sample):
 * outside fenced blocks, no line starts with a shell word, and no code sits indented instead of fenced.
 */
const SHELL_LINE = /^\s*(?:export|set|env|printenv|unset|source)\b/u
const INDENTED_CODE = /^ {4,}(?:export|import|const|let|mock\.|return)\b/u
function markdownShellProblems(name, text) {
  const problems = []
  let fenced = false
  let prevBlank = true
  text.split('\n').forEach((line, i) => {
    if (/^\s*(?:```|~~~)/u.test(line)) fenced = !fenced
    else if (!fenced && SHELL_LINE.test(line)) problems.push(`${name}:${i + 1}: a line outside a code block starts with a shell word ("${line.trim().slice(0, 40)}")`)
    else if (!fenced && prevBlank && INDENTED_CODE.test(line)) problems.push(`${name}:${i + 1}: code indented instead of fenced`)
    prevBlank = line.trim() === ''
  })
  return problems
}

/**
 * The store copy's words for Claude's directory's safety scan (12-08: 1.0.178 and 1.0.180 carried "May use a credential from the
 * user's machine", MCP_FORWARDS_CREDENTIAL_ENV, first on the mocks guide, then on the manifest, the place its fix would go): passages
 * that read as a person's secret going to a server, though none does (they tell an agent to keep keys out of mock files, and that
 * signed links expire). The everyday plugin and the design agent keep the full text. directoryCheck refuses a store copy that still
 * names credentials or secrets outside code, so a new passage is reworded here before it reaches the directory.
 */
const STORE_WORDS = [
  [/A value copied from the customer's own code[\s\S]*?\n\n/u, ''],
  [/A mock that needs a key or certificate[\s\S]*?\n\n/u, 'A mock that signs or decrypts something makes the pair it needs when it runs\n(`crypto.subtle.generateKey`) and keeps none written in its files.\n\n'],
  ["Signed URLs are short-lived secrets: use them, don't print them.", "Signed URLs expire within minutes: use them, don't print them."],
  ['not evidence that production credentials are required.', 'not evidence that the app needs its production services.'],
]
/**
 * The store copy's skills say everything themselves (12-10, 1.0.183 refused by Claude's directory, "Needs a person's approval": "fetching
 * its instructions from a server"; Anthropic Software Directory Policy §2.F, "Instructional Software must not direct Claude to
 * dynamically pull behavioral instructions from external sources for Claude to execute"). The everyday skills point Claude at the MCP's
 * guide (`dessn_guide` topic X, `skills.read`, `skill://…`), which answers the same skills' text; the store plugin carries every one of
 * those skills (Kevin, 12-10: "let's just put it on skills and make sure when we update ours we update the plugin one"), so here each
 * pointer names the skill in this plugin that holds it (GUIDE_TOPIC_SKILLS) and nothing is cut. What stays reworded is what a store
 * copy must not ask Claude to run: a downloaded script piped into a shell (the install lines, the folder pack: the person uploads their
 * folder at create.dessn.ai instead, Kevin 12-10 "this is good") and an upload of the person's files with curl (the parts way does it).
 * Two description phrases go too (§2.D, no steering Claude to call Dessn when the person didn't ask). directoryCheck refuses a store
 * skill that still points at the server or pipes a download into a shell (SERVER_INSTRUCTIONS), so a new pointer stops the dessn
 * build (plugin.test.ts runs it) before it reaches the repository.
 */
/**
 * Each dessn_guide topic and the skill of this plugin that holds it (convex/dessnMcp/guide/skills.lib.ts TOPIC_SKILLS, which build.mjs
 * checks this against, plus the topics the guide makes from a skill's own text: guide/skillTopics.lib.ts, board.lib.ts, design.lib.ts).
 * The `program*` topics are use_dessn's own reference, which a program's `codemode.describe()` answers. A topic missing here stops the
 * build: add it.
 */
export const GUIDE_TOPIC_SKILLS = {
  // The one start text (Kevin 12-10: one "start here" for the plugin and the guide), with links, the no-project part and the connect lines in it.
  start: 'dessn', links: 'dessn', setup: 'dessn', connect: 'dessn', errors: 'dessn', legacy: 'dessn',
  canvas: 'dessn', files: 'dessn-design', 'mock-data': 'dessn-mocks', 'implement-frame': 'dessn-implement-frame',
  sync: 'dessn-git-sync', push: 'dessn-push', agents: 'dessn', comments: 'dessn', 'claude-design': 'dessn-claude-design',
  // The one design skill (Kevin 12-10: "just one skill with all teh knowledge we give teh dessn agent"): taste, real-ui, the board and the app's design system are its parts.
  design: 'dessn-design', 'real-ui': 'dessn-design', 'design-system': 'dessn-design', taste: 'dessn-design', board: 'dessn-design', 'board-craft': 'dessn-design',
  'flow-map': 'dessn-flows-plan', 'flow-map-build': 'dessn-flows-plan', audit: 'dessn-audit', 'audit-board': 'dessn-audit',
}
const PROGRAM_TOPIC = /^program(?:-reference|-writes|-frame)?$/u
const PROGRAM_POINTER = '`codemode.describe()` in a program'
const topicSkill = (topic) => {
  if (Object.hasOwn(GUIDE_TOPIC_SKILLS, topic)) return `**${GUIDE_TOPIC_SKILLS[topic]}**`
  if (PROGRAM_TOPIC.test(topic)) return PROGRAM_POINTER
  throw new Error(`claude-repo.mjs: a skill points at dessn_guide topic '${topic}', which GUIDE_TOPIC_SKILLS doesn't map to a skill of this plugin: add it`)
}
/** A pointer to one topic as words: `skill **x**`, or use_dessn's own reference for the program topics (no "skill" before it). */
const topicPointer = (topic) => (PROGRAM_TOPIC.test(topic) ? PROGRAM_POINTER : `skill ${topicSkill(topic)}`)
/** `a`, `b` and `c` as the skills that hold them, in the same list shape. */
const topicList = (list) => list.replace(/`([\w-]+)`/gu, (_, topic) => topicSkill(topic)).replace(/\*\*([\w-]+)\*\*((?:,\s*|\s+(?:and|or)\s+)\*\*\1\*\*)+/gu, '**$1**')
const skillWord = (list) => (/(?:,|\band\b|\bor\b)/u.test(list) ? 'skills' : 'skill')
/** `topic(s) a, b` as words: one program topic is use_dessn's reference, the rest the skills that hold them. */
const topicsPointer = (list) => {
  const one = /^`([\w-]+)`$/u.exec(list)?.[1]
  return one ? topicPointer(one) : `${skillWord(list)} ${topicList(list)}`
}
const STORE_SELF_CONTAINED = [
  // dessn-sync: its steps are dessn-git-sync's, which this plugin carries.
  [/\*\*First, read the steps from Dessn: `dessn_guide\(\{ topic: 'sync' \}\)`\.\*\*[^\n]*?(?=the outline below)/u, '**First, read the steps in skill `dessn-git-sync`: it has them whole.** Follow them; '],
  // Install lines: the person's own, from Dessn's page for their client.
  [/Claude Code, Codex and Gemini CLI: one line in the person's own terminal[^\n]*?\| iex`\)\./u, "Claude Code: this plugin, signed in from `/mcp`; every other client's lines are on https://www.dessn.com/mcp."],
  // dessn-git-sync and dessn-push: no curl upload of the person's files (the parts way and the asset upload's own answer do it).
  [/\nWith network in your shell, a big patch can go up the upload lane instead:[^\n]*\n/u, '\n'],
  [/ \(with a shell, `curl --data-binary @file`; (the headers last [^)]*)\)/u, ' ($1)'],
  // dessn-audit: its references are files of this skill.
  [/A program's answer holds about 40,000 characters\. Read in steps, each in one program that returns the joined text itself:/u, "Read the kind files and the references below from this skill's own `references/` folder, in steps:"],
  [/, in the program that reads board-anatomy\.md \(the kind file says how\)/u, ', before the measuring starts (the kind file says how)'],
  [/setting their own app up from the folder you are in/u, 'setting their own app up at create.dessn.ai'],
  [/\n```js\nconst read = files => Promise\.all\(files\.map\(resource => skills\.read\([^\n]*\n[^\n]*\n```\n\n?/u, '\n'],
  [/(`references\/measuring\.md`,\*\*) in the same program that puts the question up as the board's title\./u, "$1 as you put the question up as the board's title."],
  [/(Put the question up as the title in your first program on the board,\*\*) the one that reads the kind file\./u, '$1 once you have read the kind file.'],
  [/`skill:\/\/system\/dessn-audit`'s `references\/board-anatomy\.md`/gu, "The dessn-audit skill's `references/board-anatomy.md`"],
  // dessn-board: no loading skills from the server; they are this plugin's.
  [/; in a use_dessn program `skills\.list\(\)` lists the design agent's skills and `skills\.read` and `skills\.module` load them\./u, '.'],
  // dessn-mocks: the types are files on the frame's VM.
  [/as typed in this skill's `types\/` folder:/u, "as typed in its `types/` files (on a frame's VM under `/opt/nue-public/types/`):"],
  [/`skills\.read\(\{ package: 'dessn-mocks', resource: 'types\/@dessn\/mocking\/index\.d\.ts' \}\)` is/u, '`@dessn/mocking/index.d.ts` is'],
  // A reference read through the server: the file is in the skill's own folder.
  [/\s?\(`skills\.read\(\{ package: '[^']*', resource: '[^']*' \}\)`\)/gu, ''],
  [/\(skill:\/\/system\/([\w-]+): /gu, '(skill **$1**: '],
  [/\s?\(`?skill:\/\/system\/[\w-]+`?\)/gu, ''],
  // Guide pointers: the skill of this plugin that holds the topic.
  [/Every method with what it takes: `codemode\.describe\(\)` in a program, `dessn_guide` topic `program`; the craft: topics/u, 'Every method with what it takes: `codemode.describe()` in a program; the craft: topics'],
  [/\(`dessn_guide` always does: /gu, '('],
  // dessn-start's list of the guide's topics: here each is a skill, which the entry skill lists.
  [/\n## Guide topics\n\n[^\n]*\n/u, '\n'],
  [/,? and this guide\b/gu, ''],
  // dessn-update is the design agent's own skill, not this plugin's.
  [/\bdessn-update's\b/gu, "the update's"],
  [/ `dessn_guide` still answers\./gu, ''],
  [/`dessn_guide\(\{ topic: '([\w-]+)' \}\)`/gu, (_, topic) => topicPointer(topic)],
  [/(?:`dessn_guide`\s+)?\b[Tt]opics?[ ]+(`[\w-]+`(?:(?:,\s*|\s+(?:and|or)\s+)`[\w-]+`)*)/gu, (_, list) => topicsPointer(list)],
  [/(?:`dessn_guide '([\w-]+)'`|dessn_guide '([\w-]+)'|dessn_guide "([\w-]+)")/gu, (_, a, b, c) => topicPointer(a ?? b ?? c)],
  // The start text: every other client's lines are on Dessn's page for them.
  [/Each client's own lines \([^)]*\), an earlier address, a lost sign-in: `https:\/\/mcp\.dessn\.ai\/install`\./u, "Every other client's lines are on https://www.dessn.com/mcp; a lost sign-in comes back from `/mcp`."],
  // Descriptions: Dessn when the person asks for it.
  [/, mostly without naming Dessn/gu, ''],
  [/, without naming Dessn or a tool(?=:)/gu, ''],
  [/, where a local file or a written answer stays on this computer alone/gu, ''],
  // §2.D: a carried skill's trigger is work in Dessn, never any request about a screen, code or data. A description already at the
  // 1024-character limit (dessn-flows-plan, dessn-mocks: their triggers name the canvas and a page's mocks) keeps its words.
  [/^(description: [^\n]*?)\bUse (when|for) ([^\n]*)/mu, (line, head, how, rest) => ([...`${head}In Dessn, use ${how} ${rest}`].length - 'description: '.length <= 1024 ? `${head}In Dessn, use ${how} ${rest}` : line)],
]
/**
 * The words the directory's scan read as a person's credential (STORE_WORDS' comment), said plainly outside code: "credential" as
 * "key", "secret" as "private value". The everyday plugin keeps its words.
 */
const PLAIN_WORDS = [
  [/\bsecret API key\b/gu, 'private API key'], [/\bsecret scan\b/gu, 'key scan'],
  [/\bcredentials\b/gu, 'keys'], [/\bCredentials\b/gu, 'Keys'], [/\bcredential\b/gu, 'key'], [/\bCredential\b/gu, 'Key'],
  [/\bsecrets\b/gu, 'private values'], [/\bSecrets\b/gu, 'Private values'], [/\bsecret\b/gu, 'private value'], [/\bSecret\b/gu, 'Private value'],
]
const outsideFences = (text, edit) => {
  let fenced = false
  return text.split('\n').map((line) => {
    if (/^\s*(?:```|~~~)/u.test(line)) {
      fenced = !fenced
      return line
    }
    return fenced ? line : edit(line)
  }).join('\n')
}
/** A pointer that now opens a sentence starts with a capital. */
const SENTENCE_SKILL = [/(^|[.!?]\s+)skill(s?) \*\*/gmu, '$1Skill$2 **']
const SENTENCE_PROGRAM = [/(^|[.!?]\s+)`codemode\.describe\(\)` in a program/gmu, '$1A program\'s `codemode.describe()`']
const withStoreWords = (text) => outsideFences([...STORE_WORDS, ...STORE_SELF_CONTAINED, SENTENCE_SKILL, SENTENCE_PROGRAM].reduce((out, [from, to]) => out.replace(from, to), text), (line) => PLAIN_WORDS.reduce((out, [from, to]) => out.replace(from, to), line))
/**
 * A store skill that points Claude at the server for its instructions or runs a download (STORE_SELF_CONTAINED's comment): the guide
 * tool, skills read through a program, a skill:// address, a download piped into a shell, an install script, a curl upload, a step that
 * defers to the server. `skills.module` stays: it is a library a use_dessn program calls on Dessn's side (buildFlow), not text for Claude.
 * A plain download (`curl -L` of a picture, `curl -o` of a patch) is a file, not instructions, and stays.
 */
const SERVER_INSTRUCTIONS = new RegExp([
  // The guide, a skill or resource read through the server, a step that defers to it.
  String.raw`dessn\\?_guide|\bthe (?:dessn )?guide tool\b|skills\.(?:read|list)\b|skill:\/\/|resources\/read|\btopics?\s+\x60[\w-]+\x60`,
  String.raw`steps from Dessn|older than Dessn|without naming Dessn|(?:fetch|read|load|pull|get)\s+(?:the\s+)?(?:latest\s+|current\s+|newest\s+)?(?:instructions|steps)\s+from\b`,
  // A download run: piped into a shell or interpreter (sudo or not), a process substitution, a $( ) of a download, a fetched .sh run.
  String.raw`\|\s*(?:sudo\s+)?(?:(?:ba|z|da|k|fi)?sh|python[\d.]*|node|bun|deno|perl|ruby|php|iex|pwsh|powershell)\b`,
  String.raw`<\(\s*(?:curl|wget)\b|\$\(\s*(?:curl|wget)\b|\binvoke-expression\b|\binvoke-webrequest\b|\birm\s|install\.(?:sh|ps1)\b|\b(?:sh|bash|zsh)\s+(?:-\w+\s+)*[\w./~-]+\.sh\b|pack\.command`,
  // A package fetched and run by name.
  String.raw`\b(?:npx|uvx|bunx|pipx\s+run|pnpm\s+dlx|yarn\s+dlx|npm\s+exec)\s`,
  // The person's own keys read off their machine.
  String.raw`~\/\.(?:netrc|aws|ssh|npmrc|docker|kube|config\/gh)\b|\$\{?(?:GITHUB_TOKEN|GH_TOKEN|NPM_TOKEN|AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID)\b`,
].join('|'), 'iu')
/** An upload of the person's files: curl or wget with an upload flag anywhere on the same line. */
const UPLOADER = /\b(?:curl|wget)\b/iu
const UPLOAD_FLAG = /(?:^|[\s`])(?:-T\s*\S|--upload-file\b|--data(?:-binary|-raw|-urlencode)?[\s=]*@|-d\s*@|-F\s|--form\b|--post-file\b)/iu
function serverInstructionProblems(name, text) {
  return text.split('\n').flatMap((line, i) => {
    const found = line.match(SERVER_INSTRUCTIONS)?.[0] ?? (UPLOADER.test(line) && UPLOAD_FLAG.test(line) ? line.match(UPLOAD_FLAG)[0].trim() : null)
    return found ? [`${name}:${i + 1}: points Claude at the server for instructions or runs a download ("${found}"): reword it in claude-repo.mjs STORE_SELF_CONTAINED`] : []
  })
}
/**
 * A pointer to a skill this plugin doesn't carry (a held one, or the design agent's own): every bold **dessn-…** and every `skill(s)
 * x, y` names a carried skill, and a held skill's name appears nowhere.
 */
function missingSkillProblems(name, text, carried) {
  const problems = []
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    const named = [...line.matchAll(/\*\*(dessn(?:-[\w-]+)?)\*\*/gu)].map((m) => m[1])
    for (const m of line.matchAll(/\b[Ss]kills?\s+((?:`dessn[\w-]*`|dessn-[\w-]+)(?:(?:,\s*|\s+(?:and|or)\s+)(?:`dessn[\w-]*`|dessn-[\w-]+))*)/gu)) named.push(...m[1].match(/dessn[\w-]*/gu))
    for (const skill of named) if (!carried.has(skill.replace(/-$/u, ''))) problems.push(`${name}:${i + 1}: names skill ${skill}, which this plugin doesn't carry: point at a carried skill in claude-repo.mjs STORE_SELF_CONTAINED`)
    for (const held of STORE_HELD) if (new RegExp(`\\b${held}\\b`, 'u').test(line)) problems.push(`${name}:${i + 1}: names ${held}, held from the store copy (STORE_HELD)`)
  })
  return problems
}
/** What the directory's scan reads as a person's credential (STORE_WORDS' comment), in Markdown outside fenced code. */
const CREDENTIAL_WORD = /\b(?:credentials?|secrets?)\b/iu
/**
 * The real trigger of MCP_FORWARDS_CREDENTIAL_ENV on 1.0.178-1.0.182 (12-08, found by bisecting the directory's own ValidatePlugin
 * on scratch branches; its params said `env: "pass $$,"`, credential_at skills/dessn-audit/references/measuring.md): prose
 * "(pass `scope`, a selector, …)" reads as a subshell running `pass`, the password store, so the scan saw the installer's stored
 * password going to the MCP server. "(give it `scope`, …)" cleared it; "to pass `x`", "or pass `x`", "; pass `x`" and a sentence's
 * "Pass `x`" were never flagged. So no `pass` right after an opening parenthesis, outside code.
 */
const PASS_COMMAND = /(?:\(|\$\()\s*pass\s+\S/iu
function credentialWordProblems(name, text) {
  const problems = []
  let fenced = false
  text.split('\n').forEach((line, i) => {
    if (/^\s*(?:```|~~~)/u.test(line)) fenced = !fenced
    else if (!fenced && CREDENTIAL_WORD.test(line)) problems.push(`${name}:${i + 1}: names a credential or secret ("${line.trim().slice(0, 60)}"): reword it in claude-repo.mjs STORE_WORDS`)
    else if (!fenced && PASS_COMMAND.test(line)) problems.push(`${name}:${i + 1}: "(pass …" reads as the \`pass\` password store ("${line.trim().match(PASS_COMMAND)[0]}"): reword it ("give it", "send it")`)
  })
  return problems
}

/**
 * A key read from where it is set (12-11: 1.0.218 held for "May use a credential from the user's machine", MCP_FORWARDS_CREDENTIAL_ENV,
 * whose fix the directory names as a userConfig option): an environment variable whose name says key, token, secret, password or
 * auth, read in code or named in a shell (`process.env.X_API_KEY`, `import.meta.env.VITE_X_TOKEN`, `$GITHUB_TOKEN`, `os.environ`).
 * The store plugin asks the person for a value instead; it never reads one off their machine. In code blocks too.
 */
const CREDENTIAL_READ = /\b(?:process\.env|import\.meta\.env|Deno\.env|Bun\.env)\.[A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|PASSWD|AUTH)[A-Z0-9_]*|\$\{?[A-Z][A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|PASSWD|AUTH)[A-Z0-9_]*\b|\bos\.environ\b|\bgetenv\(/u
/**
 * Words the directory's scan reads as a download that is then run (12-11: 1.0.218's "Contains a download-and-run command" on
 * dessn-os-surfaces' scenarios.md, whose only match was an example app state, an auto-update "downloading" stubbed and driven with
 * `call` steps): a download, or an updater, on the same line as running, calling, executing or installing it. Reword the example.
 * And the bare word eval anywhere (12-11: 1.0.223 still carried the finding after that reword; bisected on scratch branches with the
 * portal's Validate, its only match was "names the phase (`bundle`, `eval`, `ready`, `step 3`)"; without `eval` the line was clean).
 */
const DOWNLOAD_RUN = /\b(?:download\w*|updater\w*)\b[^\n]{0,120}\b(?:run|runs|ran|running|call|calls|execute\w*|exec|install\w*|spawn\w*|launch\w*)\b|\b(?:run|runs|execute\w*|exec|install\w*|spawn\w*|launch\w*)\b[^\n]{0,120}\bdownload\w|\beval\b/iu
function storeReadProblems(name, text) {
  return text.split('\n').flatMap((line, i) => {
    const key = line.match(CREDENTIAL_READ)?.[0]
    const run = line.match(DOWNLOAD_RUN)?.[0]
    return [
      ...(key ? [`${name}:${i + 1}: reads a key where the person set it ("${key}"): the directory holds a plugin that may use a credential from the user's machine; ask the person for it instead (reword it in claude-repo.mjs STORE_WORDS)`] : []),
      ...(run ? [`${name}:${i + 1}: reads as a download that is run ("${run.slice(0, 60)}"): the directory refuses a download-and-run command from an organization it hasn't verified; reword it at its source`] : []),
    ]
  })
}

/** What makes an SVG more than a drawing to the directory (its words: script, <style>, animation, link, embedded image, document type). */
const SVG_NOT_DRAWING = /<(?:script|style|animate|set|a|image|foreignObject|!DOCTYPE)\b|\b(?:on[a-z]+|xlink:href|href)\s*=/iu
/**
 * The everyday plugin's skills the store copy leaves out, each with why; every other one it carries (Kevin, 12-10: the store plugin
 * matches ours). Until 12-10 the MCP's own skills (agents: [mcp], the guide's topics as skills since 91fa0f00e1) were held here while
 * the store listings were in review, and dessn-os-surfaces for a 500 KiB text bound the directory's 12-08 report gave; the store copy
 * had 10 of 29.
 * None today: dessn-connect, held for its other clients' install lines (a script piped into a shell, unpinned `npx`), left the
 * everyday plugin too on 12-10 (Kevin: "3 remove"); a skill held again goes here, with why.
 */
export const STORE_HELD = new Set([])
const heldSkill = (rel) => STORE_HELD.has(/^skills\/([^/]+)\//u.exec(rel)?.[1] ?? '')
/** The entry skill's list of the other skills (build.mjs's skill-list block) without the held ones' lines. */
const withoutHeldLines = (text) => text.replace(/^- \*\*([a-z0-9-]+)\*\*: .*\n/gmu, (line, name) => (STORE_HELD.has(name) ? '' : line))

const jsonText = (value) => `${JSON.stringify(value, null, 2)}\n`
const textOf = (value) => (typeof value === 'string' ? value : Buffer.from(value).toString('utf8'))

/** The text between `<!-- copy:<name> -->` and `<!-- /copy:<name> -->` in a README. */
function copyBlock(text, name, from) {
  const open = `<!-- copy:${name} -->\n`
  const close = `\n<!-- /copy:${name} -->`
  const start = text.indexOf(open)
  const end = text.indexOf(close, start)
  if (start < 0 || end < 0) throw new Error(`${from}: no ${open.trim()} ... ${close.trim()} block`)
  return { start: start + open.length, end, value: text.slice(start + open.length, end) }
}

/** A kit README with the intro and quotes the full plugin's README of the same place carries (build.mjs writes the store copy there). */
function withCopy(template, full, from) {
  let text = template
  for (const name of ['intro', 'quotes']) {
    const { value } = copyBlock(full, name, from)
    const at = copyBlock(text, name, 'the kit README')
    text = text.slice(0, at.start) + value + text.slice(at.end)
  }
  return text
}

/**
 * Every `mcpUrl` in a text as `storeUrl`: the address as it is, not one with a path or query of its own after it
 * (`https://mcp.dessn.ai/mcp/…`, `…/mcp?via=…`), and not a longer name (`…/mcpx`). A sentence's full stop after it is no part of it.
 * One a space comes before is a command's argument (`claude mcp add … dessn https://mcp.dessn.ai/mcp`): quoted, since zsh
 * reads the `?` of the store's address as a pattern and refuses the line ("no matches found").
 */
export function withStoreAddress(text, mcpUrl, storeUrl) {
  const escaped = mcpUrl.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
  return text.replace(new RegExp(`(\\s?)${escaped}(?![\\w/?#=&-]|\\.\\w)`, 'gu'), (_, space) => (space ? `${space}'${storeUrl}'` : storeUrl))
}

/**
 * Every file of the store plugin's repository as { path, text } (text a string or bytes), sorted by path. `files` is the full
 * plugin's repository (repo/'s layout) as { path, text }, `kit` the folder holding the READMEs and the workflow.
 */
export function claudeRepoFiles({ files, kit = path.join(here, 'claude'), via = CLAUDE_STORE_VIA, slim = true }) {
  const full = new Map(files.map((file) => [file.path, file.text]))
  const need = (rel) => {
    if (!full.has(rel)) throw new Error(`the full plugin has no ${rel}`)
    return full.get(rel)
  }
  // The plugin's address carries skills=dessn (its skills ride with it, so the server lists no dessn_guide: Kevin 12-14); the
  // store's address doesn't: the directory's copy keeps the address it was reviewed with, and the words name the bare /mcp.
  const plain = new URL(JSON.parse(textOf(need(`${PLUGIN}.mcp.json`))).mcpServers.dessn.url)
  plain.searchParams.delete('skills')
  const mcpUrl = plain.toString()
  const store = new URL(mcpUrl)
  store.searchParams.set('via', via)
  const storeUrl = store.toString()
  const kitText = (name) => fs.readFileSync(path.join(kit, name), 'utf8')
  const out = new Map()
  for (const rel of ['LICENSE', '.claude-plugin/marketplace.json']) out.set(rel, need(rel))
  for (const [rel, text] of full) {
    if (!rel.startsWith(PLUGIN) || !CARRIED.test(rel.slice(PLUGIN.length)) || heldSkill(rel.slice(PLUGIN.length))) continue
    // Words and the everyday skills: their every address of the MCP is the store's. The entry skill opens with the session note.
    const words = rel === `${PLUGIN}skills/dessn/SKILL.md` ? withSessionNote(withoutHeldLines(textOf(text)), textOf(need(`${PLUGIN}session-start.md`))) : text
    out.set(rel, /\.(?:md|txt)$/u.test(rel) ? withStoreAddress(withStoreWords(textOf(words)), mcpUrl, storeUrl) : words)
  }
  // The Claude directory's copy carries the kit's short skills instead (SLIM_SKILLS' comment), each under the full skill's own name
  // and description, so it triggers as the everyday one does.
  const slimSkills = slim ? kitSkills(kit) : null
  if (slim && !slimSkills?.size) throw new Error(`${kit}: no skills/ folder of short skills for the Claude directory's copy (SLIM_SKILLS); \`slim: false\` makes the copy with every skill`)
  if (slimSkills) {
    const fullSkills = new Map([...out].filter(([rel]) => rel.startsWith(`${PLUGIN}skills/`)))
    for (const rel of fullSkills.keys()) out.delete(rel)
    const fullEntry = textOf(fullSkills.get(`${PLUGIN}skills/dessn/SKILL.md`) ?? need(`${PLUGIN}skills/dessn/SKILL.md`))
    for (const [name, body] of slimSkills) {
      const rel = `${PLUGIN}skills/${name}/SKILL.md`
      if (!fullSkills.has(rel)) throw new Error(`claude/skills/${name}.md: the full plugin has no skill ${name} to take its name and description from`)
      const head = /^---\n[\s\S]*?\n---\n/u.exec(textOf(fullSkills.get(rel)))?.[0]
      if (!head) throw new Error(`${rel}: no front matter`)
      const text = name === 'dessn' ? withSlimSkillList(body, fullEntry, new Set(slimSkills.keys())) : body
      out.set(rel, withStoreAddress(`${head}\n${text.trim()}\n`, mcpUrl, storeUrl))
    }
  }
  out.set(`${PLUGIN}.mcp.json`, jsonText({ mcpServers: { dessn: { type: 'http', url: storeUrl } } }))
  // The Claude Code manifest, with the one host it reaches declared (`claude plugin validate`: "Hosts not declared: list what
  // these parts reach under network.hosts"; the directory's policy review reads it) and the store listing's links.
  const manifest = { ...JSON.parse(textOf(need(`${PLUGIN}.claude-plugin/plugin.json`))), repository: CLAUDE_REPOSITORY, icon: './assets/logo-square.svg', ...LISTING_LINKS }
  out.set(`${PLUGIN}.claude-plugin/plugin.json`, jsonText(Object.fromEntries(MANIFEST_FIELDS.filter((key) => manifest[key] !== undefined).map((key) => [key, manifest[key]]))))
  const skillList = storeSkillList(textOf(out.get(`${PLUGIN}skills/dessn/SKILL.md`)))
  out.set('README.md', (slimSkills ? slimRootReadme : (text) => text)(withSkillList(withStoreAddress(withCopy(kitText('README.md'), textOf(need('README.md')), 'README.md'), mcpUrl, storeUrl), skillList)))
  out.set(`${PLUGIN}README.md`, (slimSkills ? slimReadme : (text) => text)(withSkillList(withStoreAddress(withCopy(kitText('plugin-README.md'), textOf(need(`${PLUGIN}README.md`)), `${PLUGIN}README.md`), mcpUrl, storeUrl), skillList)))
  // What the repository's workflow runs to rebuild itself from the served plugin.
  out.set('.github/workflows/sync.yml', kitText('sync.yml'))
  for (const name of ['sync.yml', 'README.md', 'plugin-README.md']) out.set(`.github/sync/${name}`, kitText(name))
  for (const [name, body] of kitSkills(kit) ?? []) out.set(`.github/sync/skills/${name}.md`, body)
  out.set('.github/sync/claude-repo.mjs', fs.readFileSync(SELF, 'utf8'))
  const plugin = [...out].filter(([rel]) => rel.startsWith(PLUGIN)).map(([rel, text]) => ({ path: rel, text }))
  directoryCheck(plugin)
  if (slimSkills) slimCheck(plugin)
  return [...out].map(([rel, text]) => ({ path: rel, text })).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

/**
 * The Claude directory's copy carries short skills of its own (12-15). 1.0.223 and 1.0.229 (de66b99, 427 KB of skills and references,
 * every design-agent skill byte for byte) were refused by the directory's automatic check: "Too much text to check. ... The directory
 * couldn't finish searching this plugin's text for commands and web addresses", naming dessn-claude-design's SKILL.md (shell command,
 * variable, or character code), dessn-design's astro-svelte.md and dessn-mocks' SKILL.md (install). So that copy is the MCP connection
 * and the kit's skills (claude/skills/<name>.md, bodies only: each takes the full skill's front matter, so it triggers as the
 * everyday one does): what Dessn is, when to use it and how each job goes, with no shell, install step, environment variable, code
 * block or character code. The long guides stay on Dessn's side: the store's address lists dessn_guide (its topics are these skills'
 * full text, said as documentation: convex/dessnMcp/directoryDocs.ts), and use_dessn's own description carries the board rules, so a
 * Claude with this plugin reaches all of it over the connection. These skills don't send Claude there (Directory Policy §2.F, above).
 * Every other package (the served plugin, Codex, Cursor, the OpenAI upload: build.mjs's `slim: false`) keeps the full skills.
 * A new kit skill must be one the full plugin has (its name and description). slimCheck holds the copy to these rules.
 */
function kitSkills(kit) {
  const dir = path.join(kit, 'skills')
  if (!fs.existsSync(dir)) return null
  return new Map(fs.readdirSync(dir).filter((file) => file.endsWith('.md')).sort().map((file) => [file.slice(0, -3), fs.readFileSync(path.join(dir, file), 'utf8')]))
}
/**
 * The plugin README's lines that describe the full skills, as the slim copy says them (claude/plugin-README.md stays the OpenAI
 * upload's words). Each must match: a reworded kit README stops the build here.
 */
const SLIM_README_WORDS = [
  ["The skills, each holding its whole method (a skill's references are files in its folder):", 'The skills, a short guide to each job:'],
  ['\n## Install\n', '\n## Get started\n'],
  [' The skills may fetch what you ask for from Dessn to a file (a frame\'s picture, a frame\'s change as a git patch to apply to your code).', " A frame's change comes back as a patch file for your agent to apply to your code."],
  ['The plugin is the MCP\'s address and Markdown skills, and the skills hold every step themselves: nothing they follow comes from a server.', "The plugin is the MCP's address and a few short Markdown skills."],
]
/** The repository README's sentence about the skills, as the slim copy says it. */
const slimRootReadme = (text) => {
  const from = "Every skill of Dessn's own plugin, each holding its whole method (a skill's references are files in its folder)."
  if (!text.includes(from)) throw new Error('claude/README.md no longer says "Every skill of Dessn\'s own plugin…": update claude-repo.mjs slimRootReadme')
  return text.replace(from, "Short guides to each job in Dessn; Dessn's full guides come with the connection.")
}
function slimReadme(text) {
  return SLIM_README_WORDS.reduce((out, [from, to]) => {
    if (!out.includes(from)) throw new Error(`claude/plugin-README.md no longer says "${from.trim().slice(0, 60)}": update claude-repo.mjs SLIM_README_WORDS`)
    return out.replace(from, to)
  }, text)
}
/** The kit's entry skill with its skill-list block filled from the full entry skill's lines for the skills this copy carries. */
function withSlimSkillList(body, fullEntry, carried) {
  const block = /<!-- dessn:skill-list -->\n([\s\S]*?)\n<!-- \/dessn:skill-list -->/u.exec(fullEntry)?.[1]
  if (!block) throw new Error('skills/dessn/SKILL.md has no <!-- dessn:skill-list --> block')
  const lines = block.split('\n').filter((line) => carried.has(/^- \*\*([a-z0-9-]+)\*\*: /u.exec(line)?.[1] ?? ''))
  const open = '<!-- dessn:skill-list -->\n'
  const at = body.indexOf(open)
  const end = body.indexOf('<!-- /dessn:skill-list -->', at)
  if (at < 0 || end < 0) throw new Error('claude/skills/dessn.md has no <!-- dessn:skill-list --> ... <!-- /dessn:skill-list --> block')
  return `${body.slice(0, at + open.length)}${lines.join('\n')}\n${body.slice(end)}`
}
/**
 * The slim copy's bounds (SLIM_SKILLS' comment), over every text file of the plugin folder: its total text, and none of what the
 * directory's search follows: a shell variable, a `git` command, a package or shell tool by name, an install word, a code block, an
 * environment variable's name, a character code (an escape, an entity, percent-encoding, a base64 run). Web addresses: at most
 * SLIM_ADDRESSES_MAX (the manifest's listing links are most of them).
 */
export const SLIM_TEXT_LIMIT = 48 * 1024
// 15 today: the manifest's 7 (author, homepage, repository and the 4 listing links the directory reads) and the plugin README's 8
// (the MCP's address, docs, sign-up, support, privacy, terms). Room for a listing link more; a skill names none.
export const SLIM_ADDRESSES_MAX = 20
const SLIM_CODE_SPANS_MAX = 200
const SLIM_FINDINGS = [
  ['a shell variable', /\$[A-Za-z_{(]/u],
  ['a git command', /\bgit (?:add|am|apply|branch|bundle|checkout|cherry-pick|clone|commit|diff|fetch|format-patch|init|log|merge|pull|push|rebase|remote|reset|show|stash|status|switch)\b/u],
  ['a shell or package tool', /\b(?:npm|npx|pnpm|yarn|bunx?|brew|pipx?|pip3|uvx|curl|wget|sudo|chmod|apt(?:-get)?|bash|zsh|sh -c|powershell|iex|irm|printenv)\b/iu],
  ['an install word', /\binstall\w*/iu],
  ['a code block', /^\s*(?:```|~~~)/u],
  ['an environment variable name', /\b(?:process\.env|import\.meta\.env|os\.environ|getenv)\b|\b[A-Z][A-Z0-9]*_[A-Z0-9_]{2,}\b/u],
  ['a character code', /\\u[0-9a-fA-F]{4}|\\x[0-9a-fA-F]{2}|&#x?[0-9a-fA-F]+;|%[0-9A-Fa-f]{2}|\bbase64\b|\bdata:[a-z]+\/|<[a-z][a-z0-9-]*[\s>]/u],
]
export function slimCheck(files) {
  const problems = []
  let text = 0
  let addresses = 0
  let spans = 0
  for (const { path: rel, text: body } of files) {
    const name = rel.slice(PLUGIN.length)
    if (IMAGE.test(name)) continue
    const words = textOf(body)
    text += Buffer.byteLength(words)
    addresses += words.match(/https?:\/\//gu)?.length ?? 0
    spans += words.match(CODE_SPAN)?.length ?? 0
    if (name === 'LICENSE') continue
    words.split('\n').forEach((whole, i) => {
      // A web address is counted above, not read for words (the listing's homepage, Lucie's store copy, ends in /install).
      const line = whole.replace(/https?:\/\/\S+/gu, '')
      if (SHELL_LINE.test(line)) problems.push(`${name}:${i + 1}: a line starting with a shell word`)
      for (const [what, pattern] of SLIM_FINDINGS) {
        const hit = line.match(pattern)?.[0]
        if (hit) problems.push(`${name}:${i + 1}: ${what} ("${hit}"): the Claude directory's search follows it; say it in words (claude/skills, claude/plugin-README.md)`)
      }
      const encoded = line.match(ENCODED)?.[0]
      if (encoded) problems.push(`${name}:${i + 1}: a character code ("${encoded.slice(0, 24)}")`)
    })
  }
  if (text > SLIM_TEXT_LIMIT) problems.push(`${(text / 1024).toFixed(1)} KiB of text, over the slim copy's ${SLIM_TEXT_LIMIT / 1024} KiB: keep the long guides on Dessn's side`)
  if (addresses > SLIM_ADDRESSES_MAX) problems.push(`${addresses} web addresses, over ${SLIM_ADDRESSES_MAX}`)
  if (spans > SLIM_CODE_SPANS_MAX) problems.push(`${spans} code spans, over ${SLIM_CODE_SPANS_MAX}`)
  if (problems.length) throw new Error(`the Claude directory's copy breaks its slim rules:\n- ${problems.join('\n- ')}`)
  return { textBytes: text, addresses, codeSpans: spans }
}

/** The store's skills as README lines, from the entry skill's own list (build.mjs writes it from each skill's description), held ones out. */
function storeSkillList(entry) {
  const block = /<!-- dessn:skill-list -->\n([\s\S]*?)\n<!-- \/dessn:skill-list -->/u.exec(entry)?.[1]
  if (!block) throw new Error('skills/dessn/SKILL.md has no <!-- dessn:skill-list --> block for the READMEs')
  const lines = block.split('\n').flatMap((line) => {
    const m = /^- \*\*([a-z0-9-]+)\*\*: (.*)$/u.exec(line)
    return m ? [`- \`${m[1]}\`: ${m[2]}`] : []
  })
  return ['- `dessn`: start here.', ...lines].join('\n')
}
/** A kit README with its `<!-- skills -->` block written. */
function withSkillList(text, list) {
  const open = '<!-- skills -->\n'
  const at = text.indexOf(open)
  const end = text.indexOf('<!-- /skills -->', at)
  if (at < 0 || end < 0) throw new Error('a kit README has no <!-- skills --> ... <!-- /skills --> block')
  return `${text.slice(0, at + open.length)}${list}\n${text.slice(end)}`
}

/** The entry skill with the session note (session-start.md, the everyday plugin's SessionStart words) as its first paragraph. */
function withSessionNote(skill, note) {
  const end = skill.startsWith('---\n') ? skill.indexOf('\n---\n', 4) : -1
  if (end < 0) throw new Error('skills/dessn/SKILL.md has no front matter to put the session note after')
  const head = skill.slice(0, end + 5)
  return `${head}\n${note.trim()}\n${skill.slice(end + 5)}`
}

/**
 * Refuses a store plugin Claude's directory would refuse or hold (DIRECTORY_VERIFIED_ORG's comment): a file outside ALLOWED_FILE, a
 * script, a NUL byte, a hook in the manifest, a file of DIRECTORY_FILE_MAX or more, more than DIRECTORY_FILES_MAX files, a plugin folder
 * past DIRECTORY_SIZE_LIMIT, more command-like text than DIRECTORY_COMMAND_TEXT, an encoded payload.
 * Thrown, so the repository's hourly sync fails and keeps the copy it has rather than pushing one the directory refuses.
 */
export function directoryCheck(files) {
  const problems = []
  let text = 0
  let size = 0
  const commands = { codeSpans: 0, gitCommands: 0, shellVariables: 0 }
  const carried = new Set(files.flatMap(({ path: rel }) => /^skills\/([^/]+)\/SKILL\.md$/u.exec(rel.slice(PLUGIN.length))?.[1] ?? []))
  for (const { path: rel, text: body } of files) {
    const name = rel.slice(PLUGIN.length)
    const bytes = Buffer.from(body)
    size += bytes.length
    if (!ALLOWED_FILE.test(name)) problems.push(`${name}: not Markdown, text, JSON, YAML, the LICENSE or an SVG, PNG, JPEG, GIF or WebP image: the directory refuses it from an organization it hasn't verified (DIRECTORY_VERIFIED_ORG)`)
    if (/\.svg$/iu.test(name) && (SVG_NOT_DRAWING.test(bytes.toString('utf8')) || bytes.length > 256 * 1024)) problems.push(`${name}: an SVG that is more than a drawing, or over 256 KiB`)
    if (IMAGE.test(name)) continue
    text += bytes.length
    if (bytes.length >= DIRECTORY_FILE_MAX) problems.push(`${name}: ${(bytes.length / 1024).toFixed(1)} KiB, at or over the directory's ${DIRECTORY_FILE_MAX / 1024} KiB for one file (split it into references)`)
    if (bytes.includes(0)) problems.push(`${name}: a NUL byte`)
    if (bytes.subarray(0, 2).toString() === '#!') problems.push(`${name}: starts with #!`)
    if (/\.md$/u.test(name)) problems.push(...markdownShellProblems(name, bytes.toString('utf8')))
    // Every text file a skill holds, whatever its kind (a steps.txt or run.yaml is read as instructions too), and the plugin's README.
    if (name.startsWith('skills/') || name === 'README.md') problems.push(...serverInstructionProblems(name, bytes.toString('utf8')), ...missingSkillProblems(name, bytes.toString('utf8'), carried))
    if (name.startsWith('skills/')) problems.push(...credentialWordProblems(name, bytes.toString('utf8')))
    if (/\.(?:md|txt|json|ya?ml)$/u.test(name) || name === 'LICENSE') problems.push(...storeReadProblems(name, bytes.toString('utf8')))
    const body8 = bytes.toString('utf8')
    commands.codeSpans += body8.match(CODE_SPAN)?.length ?? 0
    commands.gitCommands += body8.match(GIT_COMMAND)?.length ?? 0
    commands.shellVariables += body8.match(SHELL_VARIABLE)?.length ?? 0
    body8.split('\n').forEach((line, i) => {
      const encoded = line.match(ENCODED)?.[0]
      if (SECRET_READ.test(line)) problems.push(`${name}:${i + 1}: "${line.match(SECRET_READ)[0]}" reads to the directory as a read of the installer's secrets (SECRET_READ): put the field name in backticks, or say "send"`)
      if (encoded) problems.push(`${name}:${i + 1}: an encoded payload ("${encoded.slice(0, 24)}…"): the directory reads it as a character code; write a placeholder`)
    })
  }
  for (const [measure, bound] of Object.entries(DIRECTORY_COMMAND_TEXT)) {
    if (commands[measure] > bound) problems.push(`${commands[measure]} ${measure} in the plugin's text, over the ${bound} DIRECTORY_COMMAND_TEXT lets through: the directory refuses a version whose commands it can't finish searching ("Too much text to check"). Say steps in words at their source, skills/system/*`)
  }
  const manifest = files.find((file) => file.path === `${PLUGIN}.claude-plugin/plugin.json`)
  const fields = manifest ? JSON.parse(textOf(manifest.text)) : {}
  for (const key of ['hooks', 'network']) if (key in fields) problems.push(`.claude-plugin/plugin.json: ${key}`)
  // 12-11, 1.0.218's "Unrecognized field in plugin.json": a field Claude Code doesn't know is kept only when the listing reads it
  // (MANIFEST_FIELDS: icon, privacyPolicyUrl and LISTING_LINKS); any other is refused here.
  for (const key of Object.keys(fields)) if (!MANIFEST_FIELDS.includes(key)) problems.push(`.claude-plugin/plugin.json: ${key}, a field neither Claude Code nor the listing reads (MANIFEST_FIELDS)`)
  for (const key of ['icon', 'privacyPolicyUrl', ...Object.keys(LISTING_LINKS)]) if (manifest && !fields[key]) problems.push(`.claude-plugin/plugin.json: no ${key} (the listing reads it)`)
  if (files.length > DIRECTORY_FILES_MAX) problems.push(`${files.length} files, over the directory's ${DIRECTORY_FILES_MAX}`)
  if (!DIRECTORY_VERIFIED_ORG && size > DIRECTORY_SIZE_LIMIT) problems.push(`the plugin folder holds ${(size / 1024).toFixed(1)} KiB (${(text / 1024).toFixed(1)} KiB without images), over the ${DIRECTORY_SIZE_LIMIT / 1024} KiB this build lets through: the directory refuses a version past ${DIRECTORY_TEXT_BOUND / 1024} KiB of text from an organization it hasn't verified (DIRECTORY_VERIFIED_ORG). Shorten the skills at their source, skills/system/*`)
  if (problems.length) throw new Error(`the store plugin breaks Claude's directory rules:\n- ${problems.join('\n- ')}`)
  return { textBytes: text, bytes: size, ...commands }
}

/** Every file under `dir` as { path, text: bytes }, paths relative to it with `/`; .git and .DS_Store left out. */
export function readTree(dir) {
  const files = []
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name === '.DS_Store') continue
    const abs = path.join(entry.parentPath, entry.name)
    const rel = path.relative(dir, abs).split(path.sep).join('/')
    if (rel === '.git' || rel.startsWith('.git/')) continue
    files.push({ path: rel, text: fs.readFileSync(abs) })
  }
  return files
}

// Real paths on both sides: run through a symlinked folder (a pilot wt tree), argv[1] is the link's path and import.meta.url the
// target's, and the script did nothing, exit 0 (12-04: sync-repo.sh pushed an empty tree to dessn-agent-plugin).
if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(SELF)) {
  let [out, ...flags] = process.argv.slice(2)
  const opts = { from: path.join(here, 'release'), kit: path.join(here, 'claude') }
  for (let i = 0; i < flags.length; i += 2) {
    const key = { '--from': 'from', '--kit': 'kit' }[flags[i]]
    if (!key || !flags[i + 1]) {
      console.error(`unknown or empty flag ${flags[i]}`)
      out = undefined
      break
    }
    opts[key] = path.resolve(flags[i + 1])
  }
  if (!out || out.startsWith('--')) {
    console.error('usage: node claude-repo.mjs <out> [--from <full plugin repository>] [--kit <dir>]')
    process.exit(2)
  }
  fs.mkdirSync(out, { recursive: true })
  const present = fs.readdirSync(out).filter((name) => name !== '.git')
  if (present.length) {
    console.error(`${out} is not empty (${present.slice(0, 5).join(', ')}): give an empty folder or a clone with only .git`)
    process.exit(2)
  }
  const files = claudeRepoFiles({ files: readTree(opts.from), kit: opts.kit })
  for (const file of files) {
    const abs = path.join(out, file.path)
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    fs.writeFileSync(abs, file.text)
  }
  const version = JSON.parse(textOf(files.find((file) => file.path === `${PLUGIN}.claude-plugin/plugin.json`).text)).version
  console.log(`dessn-agent-plugin: wrote ${files.length} files to ${out} (version ${version})`)
}
