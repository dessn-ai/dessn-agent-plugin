# Headless CMS rendering hosts (Sitecore JSS / XM Cloud)

A headless-CMS site keeps its pages in the CMS, as a route tree, and its
repository holds only the rendering host: a catch-all route
(`pages/[[...path]].tsx`), a component factory (`temp/componentBuilder.ts`
or `componentFactory`) and the components. The content never lives in the
repository or in an upload. It is a mock to write from what the code reads,
not access or an export to ask the person for: the components' field types,
the variants they export and the queries the host sends say what the
content looks like. Invented content (a plausible brand, pages, prices,
menu and footer links) is the stand-in until the person brings their own;
say in the setup notes that it is invented.

Contentful, Sanity and Storyblok sites have the same shape (a route tree in
the CMS, a catch-all, a component per content type). Sanity, Contentful and
BaseHub have generated planes (`scaffolding.md`, "A headless CMS"); this file
is the Sitecore JSS case, which has none yet.

## Where a JSS host asks for its content

Which client the host uses depends on its env, and the preview sets none.
With `FETCH_WITH` unset the host uses `RestLayoutService` and
`RestDictionaryService` (axios). Its API host reads as the string
`'undefined'`, so the request is relative:
`undefined/sitecore/api/layout/render/<config>?item=<path>&sc_lang=en&sc_site=<site>`.
With `FETCH_WITH=GraphQL` the layout and dictionary come from Edge GraphQL
instead, through the edge-platform proxy URL. The host's own queries go
through a `GraphQLRequestClient` at `/sitecore/api/graph/edge` either way.
Answer every one of these, since different pages and components take
different paths:

- **REST Layout Service**: `…/sitecore/api/layout/render/<config>?item=&sc_lang=&sc_site=`
  answers `{ sitecore: { context, route } }`, the route being
  `{ name, displayName, itemId, templateName, fields, placeholders }`.
- **REST dictionary**: `…/sitecore/api/jss/dictionary/<app>/<lang>` answers
  `{ lang, app, phrases: { key: text } }`.
- **Edge GraphQL** (`/sitecore/api/graph/edge`, and the edge-platform proxy
  URL): `layout(site, routePath, language) { item { rendered } }`, where
  `rendered` is the same `{ sitecore: … }` object; the dictionary search; site
  settings; page details and items by id; language paths (the
  `site { siteInfo { routes } }` style queries a sitemap or language
  switcher sends); and each component's own query (a mega menu, breadcrumbs,
  article metadata). Read the host's `.graphql` files and `gql` strings for
  the operation names and the fields they select.
- **An unknown path** answers 404 with `{ sitecore: { context, route: null } }`.
  The host reads that as `notFound` and renders its 404 page, so a 404 page is
  that answer, not a broken mock.

`mock.graphql.query('<Operation>', …, { endpoint })` answers an operation by
name (`authoring-contract.md`, "GraphQL operations"); HTTP handlers answer the
REST routes. Keep the content in data files (one collection each for routes,
partial designs, navigation and the dictionary) and keep the handlers thin:
look the route up by path, merge, serve.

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

- `componentName` must be a component the factory registers; anything else
  renders the host's "missing component" box.
- `FieldNames` names the variant: a component file exports `Default`,
  `Banner`, `Reversed` and so on, and the value picks which one renders.
- Placeholder ids are dynamic: a container's child placeholder is
  `<name>-{DynamicPlaceholderId}` (`container-1`, `column-2-1`), so the key in
  `placeholders` has to match the parent's `params.DynamicPlaceholderId`.
- The root placeholders are the host's layout's own names (read its Layout
  component), commonly `headless-header`, `headless-main` and `headless-footer`.
- Field shapes, by the component's `Fields` type: text and rich text
  `{ value: string }`; image `{ value: { src, alt, width?, height? } }`; link
  `{ value: { href, text, target?, linktype: 'internal' | 'external', anchor?, title? } }`;
  date `{ value: '2026-…' }`; checkbox `{ value: boolean }`; number
  `{ value: number }`; a multilist or treelist an array of items
  `{ id, url, name, displayName, fields }`. Integrated-GraphQL renderings read
  `fields.data.datasource.<Field>.jsonValue` (the same `{ value }` shapes)
  instead of `fields.<Field>`; read each component's types file to see which
  it is. Some rendering parameters carry XML, such as a hero background
  `<image mediaid="…" mediaurl="…" />`.

## Partial designs

The header and footer usually come from SXA partial designs, not from the
page's own route. Sitecore merges the partials' renderings into the root
placeholders before it answers, so the mock does too: each page's
`headless-header` and `headless-footer` get the header and footer partials'
renderings, and the page's own go in `headless-main`. One partial in a data
file serves every route.

## Component-level getStaticProps

Components can export their own `getStaticProps` (or `getServerSideProps`),
which the host's component-props service runs for every rendering on the page
before it renders (a mega menu's links, breadcrumbs, article metadata), each
sending its own GraphQL query. One of them that throws, an unanswered query
included, fails the whole page, not just that component. So every component
query the page's renderings make needs an answer, and the rows it reads
(navigation trees, breadcrumbs by item id) belong in the data files with the
routes.

## Running a Pages Router page's getStaticProps in the preview

The preview runs a page's `getInitialProps` and `getServerSideProps` in the
browser, but not `getStaticProps` or `getStaticPaths` (still so on 2026-12-04;
dessn-engine `references/nextjs.md` has the Pages Router data rules). A JSS catch-all loads everything in `getStaticProps`, so without
help the page gets no `layoutData` and throws `Cannot read properties of
undefined (reading 'sitecore')`. That holds for any Pages Router site that
uses SSG (Contentful and Sanity starters, blogs). In a frame copy, one line on
the page runs it: `export async function getServerSideProps(ctx) { return
getStaticProps(ctx) }`. Without touching the page, a module redirect of `pages/_app` adds a `getInitialProps` (which the preview does run)
that calls the page's own `getStaticProps` over the mocks with the context
`next dev` passes (`{ params: { path }, locale, locales, defaultLocale,
preview: false }`, no `req`), so the host's whole page-props pipeline (site
resolution, layout, dictionary, component props, personalisation) runs
unchanged:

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

Adjust the paths to the host's (`pages/` or `src/pages/`, its 404 page) and
read its `_app` first: an App with its own `getInitialProps` needs that
called too, its result merged with these props. A new redirect needs one engine restart
(`authoring-contract.md`, "Module redirects and ESM exports").

## Other things a JSS host brings

- A BYOC or FEaaS registration bundle (rendered in the host's Scripts) can
  throw `Component name should be a string, got undefined` over the whole
  page; a module redirect that renders it as the empty element it is, when no
  page uses BYOC or FEaaS renderings, takes that away.
- `next.config.js` may import the generated `src/temp/config`, which the
  host's own scripts write before `next dev`. Where the engine reads the
  config before that file exists, the config fails to evaluate and its
  `redirects()` and `env` don't reach the preview; the pages render all the
  same.
- Editing, preview and personalisation paths (`isEditing`, `sc_mode`,
  Experience Edge preview) are off with `preview: false`; mock the normal
  mode.
