# Change log

[Guide](/component/README.md) | [Using HTMX](/HTMX.md) | [FAQ](/FAQ.md) | [Demo](/demo/README.md) | [Background](/BACKGROUND.md) | [Change log](/CHANGELOG.md)


## Version 2.0.0

Deprecating React in favour of Preact.

> This is a breaking change. Some views may need a small compatibility changes.

Following further testing, it was established that rendering in Preact is faster. A 50-item page took about 0.3 ms with React and about 0.03 ms with Preact. The HTML can differ slightly, for example how boolean attributes are rendered, but they remain functional and valid. 

### Upgrading 

To move to 2.0.0 from an earlier version, install Preact and alias `react` and `react-dom` to `preact/compat`. `preact` is a peer dependency, so the app and tsx-express share one copy. Apps that must keep using React should stay on 1.2.0.

Views can keep `import React from 'react'`, `className`, and the existing names such as `renderReact`.

## Version 1.2.0

Tidying up some rendering logic and adding more sigificant support for HTMX.

> This version was not published to npm.

Changes to be aware of when updating :

- Fixed missing `<!DOCTYPE html>`. Remove it with `doctype: false` in `ReactGlobalOptions`
- Made `react` and `react-dom` peer dependencies (so they need to be installed in your app)
- Refined `ReactResponseOptions` as a union type.
- `autoHtmxPartial` now also applies when layouts are set later, with `setReactLayouts()` or on the route. Use `partial: false` on the route to send the layouts to HTMX

Views :

- Updated `showView()` to accept `ReactResponseOptions`
- Added `partial: false` to always use the layouts, overriding `setReactPartial()` and `autoHtmxPartial`
- Added `res.renderReactFragments()` to return several views in one response
- Added `showNotFound()` and `reactErrorHandler()` helpers

HTMX :

- `autoHtmxPartial` now sets the `Vary` header, so caches keep full pages and partials apart
- Added `req.htmx` to read HTMX request headers
- Added `res.htmx` to set HTMX response headers
- Added console warning if boosted/history request is rendered as a partial
- Added optional types for `hx-*` attributes with `import "tsx-express/htmx-jsx"` to improve the TSX coding experience.

Docs :

- Updated the guide, and added HTMX, HTMX examples, FAQ and background pages
- Added a menu to every page
- Added a search and paging example to the demo

## Version 1.1.0

- Added `autoHtmxPartial` option to strip layouts for HTMX partial requests
- Added `res.setReactPartial()` to mark a response as a partial
- Added `partial: true` to `ReactResponseOptions` for a single `renderReact()` call
- HTMX autodetection keeps the full layout for boosted and history restore requests
- Later middleware and routes can still override layouts after `tsxExpress`

## Version 1.0.0

- Fixed `setReactLayouts` sharing layout state across requests
- Store and read layouts from `res.reactLayouts` for each response
- Throw render errors from `getHtml` and pass them to `next(error)`
- `getHtml()` now renders with `renderToStaticMarkup()` and returns HTML directly.
- Accept `React.memo()` and `forwardRef` views and layouts.
- Fixed `NoLayout` as a value that can be imported and passed to remove a layout.
- Removed unnecessary `next` calls from demo
- Updated tests and examples
- Updated dependencies

## Version 0.9.3

- Added `showView` helper function
- Added standard app.use pattern
- DEPRECATED `initializeReactRenderer`
- Updated dependencies

## Version 0.9.2

- Added `defaultChildLayout` property to `ReactGlobalOptions`.
- Added `childLayout` property to `ReactResponseOptions`.
- Added `setReactLayouts` to `Response`.
- Updated demo
- Updated docs

## Version 0.9.1

- Improved documentation and tests.

## Version 0.9.0

- Initial release
