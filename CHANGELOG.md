 
 # React Views for Express

A simple React view engine for Express 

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
- Removed unecessary `next` calls from demo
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

