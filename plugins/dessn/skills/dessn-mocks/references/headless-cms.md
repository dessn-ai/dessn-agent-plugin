# Headless CMS rendering hosts (Sitecore JSS / XM Cloud)

Pages live in the CMS; the repository holds a catch-all
(`pages/[[...path]].tsx`), a component factory (`temp/componentBuilder.ts` or
`componentFactory`) and components. Mock content from what the code reads (field
types, variants, queries), not an export: invent a plausible brand,
pages, prices, menu and footer links, and say so in the setup notes. Sanity,
Contentful and BaseHub have generated planes (`scaffolding.md`, "A headless
CMS"); Storyblok shares the shape; JSS has none yet.

## Where a JSS host asks for its content

With `FETCH_WITH` unset (the preview sets no env), `RestLayoutService` and
`RestDictionaryService` (axios) call, API host `'undefined'`:
`undefined/sitecore/api/layout/render/<config>?item=<path>&sc_lang=en&sc_site=<site>`.
`FETCH_WITH=GraphQL` uses Edge GraphQL via the edge-platform proxy URL.
Its own queries use a `GraphQLRequestClient` at `/sitecore/api/graph/edge`. Answer all:

- **REST Layout Service** (`…/sitecore/api/layout/render/<config>?item=&sc_lang=&sc_site=`):
  `{ sitecore: { context, route } }`, route `{ name, displayName, itemId, templateName, fields, placeholders }`.
- **REST dictionary** (`…/sitecore/api/jss/dictionary/<app>/<lang>`): `{ lang, app, phrases: { key: text } }`.
- **Edge GraphQL** (both URLs): `layout(site, routePath, language) { item { rendered } }`
  (`rendered`: the `{ sitecore: … }`), dictionary search, site settings, page
  details, items by id, `site { siteInfo { routes } }`, each component's query
  (the `.graphql` files and `gql` strings).
- **Unknown path**: 404, `{ sitecore: { context, route: null } }` (the 404 page).

Use `mock.graphql.query('<Operation>', …, { endpoint })` (`authoring-contract.md`,
"GraphQL operations") and HTTP handlers reading data files (routes, partial
designs, navigation, dictionary) by path.

## The rendering shape

A placeholder holds an array of renderings:

```ts
{
  uid: 'b1f0…', componentName: 'Hero', dataSource: '{GUID}',
  params: {
    styles: 'col-span-12 hero-dark',   // SXA's grid classes; several components crash without it
    GridParameters: 'col-span-12',
    FieldNames: 'Default',             // picks the variant: the component file's named export
    DynamicPlaceholderId: '1',         // the child placeholder's id: 'container-1'
  },
  fields: { Title: { value: 'Warmth that costs less' }, Image: { value: { src, alt, width, height } } },
  placeholders: { 'container-1': [ /* child renderings */ ] },
}
```

- An unregistered `componentName` shows "missing component".
- `FieldNames` picks the file's named export (`Default`, `Banner`, `Reversed`…).
- A child placeholder key is `<name>-{DynamicPlaceholderId}` (`container-1`,
  `column-2-1`), from the parent's params.
- Root placeholders: the Layout's (often `headless-header`/`-main`/`-footer`).
- Fields by the `Fields` type: text `{ value: string }`; image
  `{ value: { src, alt, width?, height? } }`; link `{ value: { href, text, target?, linktype: 'internal' | 'external', anchor?, title? } }`;
  date `{ value: '2026-…' }`; checkbox `{ value: boolean }`; number `{ value: number }`;
  multilist/treelist `[{ id, url, name, displayName, fields }]`.
  Integrated-GraphQL ones read `fields.data.datasource.<Field>.jsonValue` (see the types file). Some parameters are XML (`<image mediaid="…" mediaurl="…" />`).

## Partial designs

SXA partial designs' renderings go in `headless-header` and `headless-footer`,
the page's in `headless-main`; one partial serves every route.

## Component-level getStaticProps

A component's `getStaticProps` (or `getServerSideProps`) runs per rendering with
a GraphQL query; one throwing or unanswered fails the page. Answer all, rows
(navigation trees, breadcrumbs by item id) in the data files.

## Running a Pages Router page's getStaticProps in the preview

The preview runs `getInitialProps` and `getServerSideProps`, not `getStaticProps`
or `getStaticPaths` (2026-12-04; dessn-engine `references/nextjs.md`), so a JSS
catch-all (or any SSG page) throws `Cannot read properties of undefined (reading
'sitecore')`. In a frame copy, add to the page `export async function getServerSideProps(ctx)
{ return getStaticProps(ctx) }`. Or redirect
`pages/_app` to add a `getInitialProps` calling the page's `getStaticProps` with
`next dev`'s context (`{ params: { path }, locale, locales, defaultLocale, preview: false }`, no `req`):

```ts
// dessn.mocks/next-static-props.mock.ts: a non-JSX module redirect file
import { createElement } from 'react'
import { mock } from '@dessn/mocking'
import RealApp from '<real:src/pages/_app>'
import { getStaticProps as catchAll } from '../src/pages/[[...path]]'
import { getStaticProps as notFoundPage } from '../src/pages/404'

export * from '<real:src/pages/_app>'

async function pageProps(router: { asPath: string; locale?: string; locales?: string[]; defaultLocale?: string }) {
  const path = router.asPath.split(/[?#]/u)[0]!.split('/').filter(Boolean)
  const context = { params: { path }, locale: router.locale ?? 'en', locales: router.locales, defaultLocale: router.defaultLocale, preview: false }
  const result: any = await catchAll(context as never)
  if (result.notFound) return ((await notFoundPage(context as never)) as any).props ?? {}
  return result.props ?? {}   // a `redirect` result: return its destination for the App to follow
}

const App = (props: any) => createElement(RealApp, props)
App.getInitialProps = async ({ router }: any) => ({ pageProps: await pageProps(router) })
export default App

mock.module('src/pages/_app', { default: App }, { strategy: 'replace' })
```

Adjust paths (`pages/` or `src/pages/`, the 404); an `_app` with its own
`getInitialProps` needs it called and merged. A new redirect needs an
engine restart (`authoring-contract.md`, "Module redirects and ESM exports").

## Other things a JSS host brings

- A BYOC/FEaaS bundle throwing `Component name should be a string, got
  undefined`: with no such renderings, redirect it to an empty element.
- A `next.config.js` importing generated `src/temp/config` may not evaluate:
  `redirects()` and `env` miss the preview; pages render.
- `preview: false` turns off `isEditing`, `sc_mode` and Experience Edge preview:
  mock the normal mode.
