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
//   plugins/dessn/                    the full plugin's Claude Code manifest (with the one host it reaches and the store's
//                                     links), .mcp.json at the store's address, skills/, assets/, the session note, LICENSE,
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
const CARRIED = /^(?:LICENSE|assets\/[^/]+|session-fact\.sh|session-start\.md|skills\/.+)$/u
/**
 * The Dessn MCP's own skills (skills/system, agents: [mcp]; 12-08, the guide's topics as skills), which the store copies hold back
 * while their listings (Claude's directory, OpenAI's) are in review: the store keeps the skill set it was listed with. To carry them
 * there too, empty this set and run `sh sync-repo.sh claude` (the directory doors take them with the next build).
 */
const STORE_HELD = new Set(['dessn-agents', 'dessn-canvas', 'dessn-claude-design', 'dessn-comments', 'dessn-connect', 'dessn-errors', 'dessn-files', 'dessn-git-sync', 'dessn-implement-frame', 'dessn-legacy', 'dessn-links', 'dessn-mock-data', 'dessn-project-design-system', 'dessn-push', 'dessn-real-ui', 'dessn-setup', 'dessn-start', 'dessn-taste'])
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
    // Words, the everyday skills and the session note: their every address of the MCP is the store's. A logo as it is.
    const words = rel === `${PLUGIN}skills/dessn/SKILL.md` ? withoutHeldLines(textOf(text)) : text
    out.set(rel, /\.(?:md|txt)$/u.test(rel) ? withStoreAddress(textOf(words), mcpUrl, storeUrl) : words)
  }
  out.set(`${PLUGIN}.mcp.json`, jsonText({ mcpServers: { dessn: { type: 'http', url: storeUrl } } }))
  // The Claude Code manifest, with the one host it reaches declared (`claude plugin validate`: "Hosts not declared: list what
  // these parts reach under network.hosts"; the directory's policy review reads it) and the store listing's links.
  const manifest = JSON.parse(textOf(need(`${PLUGIN}.claude-plugin/plugin.json`)))
  out.set(`${PLUGIN}.claude-plugin/plugin.json`, jsonText({
    ...manifest,
    repository: CLAUDE_REPOSITORY,
    icon: './assets/logo-square.svg',
    documentationUrl: 'https://www.dessn.com/docs/mcp',
    supportUrl: 'https://www.dessn.com/support',
    termsOfServiceUrl: 'https://www.dessn.com/terms',
    network: { hosts: [store.host] },
  }))
  out.set('README.md', withStoreAddress(withCopy(kitText('README.md'), textOf(need('README.md')), 'README.md'), mcpUrl, storeUrl))
  out.set(`${PLUGIN}README.md`, withStoreAddress(withCopy(kitText('plugin-README.md'), textOf(need(`${PLUGIN}README.md`)), `${PLUGIN}README.md`), mcpUrl, storeUrl))
  // What the repository's workflow runs to rebuild itself from the served plugin.
  out.set('.github/workflows/sync.yml', kitText('sync.yml'))
  for (const name of ['sync.yml', 'README.md', 'plugin-README.md']) out.set(`.github/sync/${name}`, kitText(name))
  out.set('.github/sync/claude-repo.mjs', fs.readFileSync(SELF, 'utf8'))
  return [...out].map(([rel, text]) => ({ path: rel, text })).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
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
