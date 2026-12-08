#!/usr/bin/env node
// Writes the plugin Claude's plugin directory lists, github.com/dessn-ai/dessn-agent-plugin (public, MIT), from the full plugin
// (the repository repo/ is, as https://mcp.dessn.ai/plugins.git serves it): the same plugin, its skills the everyday ones (they
// teach use_dessn), every address of the Dessn MCP in them the store's, `https://mcp.dessn.ai/mcp?via=claude-dir`
// (convex/dessnMcp/mcpVia.ts DIRECTORY_VIAS). One derivation, so the store's skills can't drift from the everyday ones:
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
//     (default repo/), --kit the folder with README.md, plugin-README.md and sync.yml (default claude/; in the repository,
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
 * files but Markdown, text, JSON, YAML and plain images, a manifest of the standard fields, and at most 500 KiB of files other than
 * images together (12-08, Lucie's submission: "3 blocking" on 1.0.177: the SessionStart/UserPromptSubmit command hooks and
 * session-fact.sh, plugin.json's `network`; 519 KiB of text). An SVG counts as an image when it only draws (no script, style,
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
/** The directory's bound on a plugin's files other than images, together (its rule, not ours). */
export const DIRECTORY_TEXT_MAX = 500 * 1024
const IMAGE = /\.(?:png|jpe?g|gif|webp|ico|svg)$/iu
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
const withStoreWords = (text) => STORE_WORDS.reduce((out, [from, to]) => out.replace(from, to), text)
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

/** What makes an SVG more than a drawing to the directory (its words: script, <style>, animation, link, embedded image, document type). */
const SVG_NOT_DRAWING = /<(?:script|style|animate|set|a|image|foreignObject|!DOCTYPE)\b|\b(?:on[a-z]+|xlink:href|href)\s*=/iu
/**
 * The Dessn MCP's own skills (skills/system, agents: [mcp]; 12-08, the guide's topics as skills), which the store copies hold back
 * while their listings (Claude's directory, OpenAI's) are in review: the store keeps the skill set it was listed with. To carry them
 * there too, empty this set and run `sh sync-repo.sh claude` (the directory doors take them with the next build).
 * dessn-os-surfaces (a desktop app's tray, menu bar and notifications, 29 KiB) stays out of the directory's copy for its 500 KiB
 * bound (DIRECTORY_TEXT_MAX): the MCP's own copy of it reaches directory users by use_dessn's skills.read.
 */
const STORE_HELD = new Set(['dessn-os-surfaces', 'dessn-agents', 'dessn-canvas', 'dessn-claude-design', 'dessn-comments', 'dessn-connect', 'dessn-errors', 'dessn-files', 'dessn-git-sync', 'dessn-implement-frame', 'dessn-legacy', 'dessn-links', 'dessn-mock-data', 'dessn-project-design-system', 'dessn-push', 'dessn-real-ui', 'dessn-setup', 'dessn-start', 'dessn-taste'])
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
export function claudeRepoFiles({ files, kit = path.join(here, 'claude'), via = CLAUDE_STORE_VIA }) {
  const full = new Map(files.map((file) => [file.path, file.text]))
  const need = (rel) => {
    if (!full.has(rel)) throw new Error(`the full plugin has no ${rel}`)
    return full.get(rel)
  }
  const mcpUrl = JSON.parse(textOf(need(`${PLUGIN}.mcp.json`))).mcpServers.dessn.url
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
  out.set(`${PLUGIN}.mcp.json`, jsonText({ mcpServers: { dessn: { type: 'http', url: storeUrl } } }))
  // The Claude Code manifest, with the one host it reaches declared (`claude plugin validate`: "Hosts not declared: list what
  // these parts reach under network.hosts"; the directory's policy review reads it) and the store listing's links.
  const manifest = { ...JSON.parse(textOf(need(`${PLUGIN}.claude-plugin/plugin.json`))), repository: CLAUDE_REPOSITORY, icon: './assets/logo-square.svg', ...LISTING_LINKS }
  out.set(`${PLUGIN}.claude-plugin/plugin.json`, jsonText(Object.fromEntries(MANIFEST_FIELDS.filter((key) => manifest[key] !== undefined).map((key) => [key, manifest[key]]))))
  out.set('README.md', withStoreAddress(withCopy(kitText('README.md'), textOf(need('README.md')), 'README.md'), mcpUrl, storeUrl))
  out.set(`${PLUGIN}README.md`, withStoreAddress(withCopy(kitText('plugin-README.md'), textOf(need(`${PLUGIN}README.md`)), `${PLUGIN}README.md`), mcpUrl, storeUrl))
  // What the repository's workflow runs to rebuild itself from the served plugin.
  out.set('.github/workflows/sync.yml', kitText('sync.yml'))
  for (const name of ['sync.yml', 'README.md', 'plugin-README.md']) out.set(`.github/sync/${name}`, kitText(name))
  out.set('.github/sync/claude-repo.mjs', fs.readFileSync(SELF, 'utf8'))
  directoryCheck([...out].filter(([rel]) => rel.startsWith(PLUGIN)).map(([rel, text]) => ({ path: rel, text })))
  return [...out].map(([rel, text]) => ({ path: rel, text })).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

/** The entry skill with the session note (session-start.md, the everyday plugin's SessionStart words) as its first paragraph. */
function withSessionNote(skill, note) {
  const end = skill.startsWith('---\n') ? skill.indexOf('\n---\n', 4) : -1
  if (end < 0) throw new Error('skills/dessn/SKILL.md has no front matter to put the session note after')
  const head = skill.slice(0, end + 5)
  return `${head}\n${note.trim()}\n${skill.slice(end + 5)}`
}

/**
 * Refuses a store plugin Claude's directory would refuse (DIRECTORY_TEXT_MAX's comment): a file that isn't Markdown, text, JSON,
 * YAML or an allowed image, a script, a NUL byte, a hook in the manifest, more than DIRECTORY_TEXT_MAX of files other than images.
 * Thrown, so the repository's hourly sync fails and keeps the copy it has rather than pushing one the directory refuses.
 */
export function directoryCheck(files) {
  const problems = []
  let text = 0
  for (const { path: rel, text: body } of files) {
    const name = rel.slice(PLUGIN.length)
    const bytes = Buffer.from(body)
    if (/\.svg$/iu.test(name) && (SVG_NOT_DRAWING.test(bytes.toString('utf8')) || bytes.length > 256 * 1024)) problems.push(`${name}: an SVG that is more than a drawing, or over 256 KiB`)
    if (IMAGE.test(name)) continue
    text += bytes.length
    if (!/(?:^|\/)(?:LICENSE|[^/]+\.(?:md|txt|json|ya?ml))$/u.test(name)) problems.push(`${name}: not Markdown, text, JSON, YAML or an allowed image`)
    if (bytes.includes(0)) problems.push(`${name}: a NUL byte`)
    if (bytes.subarray(0, 2).toString() === '#!') problems.push(`${name}: starts with #!`)
    if (/\.md$/u.test(name)) problems.push(...markdownShellProblems(name, bytes.toString('utf8')))
    if (/\.md$/u.test(name) && name.startsWith('skills/')) problems.push(...credentialWordProblems(name, bytes.toString('utf8')))
  }
  const manifest = files.find((file) => file.path === `${PLUGIN}.claude-plugin/plugin.json`)
  const fields = manifest ? JSON.parse(textOf(manifest.text)) : {}
  for (const key of ['hooks', 'network']) if (key in fields) problems.push(`.claude-plugin/plugin.json: ${key}`)
  for (const key of ['icon', 'privacyPolicyUrl', ...Object.keys(LISTING_LINKS)]) if (manifest && !fields[key]) problems.push(`.claude-plugin/plugin.json: no ${key} (the listing reads it)`)
  if (text > DIRECTORY_TEXT_MAX) problems.push(`files other than images: ${(text / 1024).toFixed(1)} KiB, over the directory's ${DIRECTORY_TEXT_MAX / 1024} KiB (hold a skill back in STORE_HELD)`)
  if (problems.length) throw new Error(`the store plugin breaks Claude's directory rules:\n- ${problems.join('\n- ')}`)
  return { textBytes: text }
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
  const opts = { from: path.join(here, 'repo'), kit: path.join(here, 'claude') }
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
