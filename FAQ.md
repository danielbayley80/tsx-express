# FAQ

[Guide](/component/README.md) | [Using HTMX](/HTMX.md) | [FAQ](/FAQ.md) | [Demo](/demo/README.md) | [Background](/BACKGROUND.md) | [Change log](/CHANGELOG.md)

## Views

### Why does TypeScript complain `locals` is missing when I call `renderReact`?

Your view has its own properties and also uses `IViewProps`, where `locals` is required. tsx-express passes locals for you, so use `Partial<IViewProps>` in that view.

### Why is it not possible to use `partial` and `layout` together?

A partial has no layouts, so use either `{ partial: true }` or `{ layout, childLayout }`.

### Why are errors no longer logged after adding `reactErrorHandler`?

Express only logs errors that nothing else handles. Log them in your own error handler before `reactErrorHandler`, as shown in the [guide](/component/README.md#not-found-and-error-views).

## HTMX

### Do I need to use HTMX?

No. HTMX support was added for convenience but layouts, views and error handling work without it and you can use tsx-express in a similar manner to EJS, HBS, etc. 

### Do I need `autoHtmxPartial`?

When using HTMX it is the recommended pattern,  but you can manually control responses, or have separate routes for partials and full pages and use `{ partial: true }` or  `{ partial: false }` to control the flow. 

### Why did my HTMX request return a full page with the layout?

Check these :

- `autoHtmxPartial` is on
- `tsxExpress` is registered before your routes
- The route does not use `{ partial: false }`
- The request is not boosted, as those need the full page

### Why does a boosted link or the back button need the full page?

A boosted link replaces the whole body, so without the layout you would lose the rest of the page. The same applies when HTMX requests a page to restore it from the history.

### Why is there a console warning about a boosted or history restore request?

If a route forces a partial response when HTMX wanted the full page we a warning is issued to the console.  Letting`autoHtmxPartial` decide is the recommended pattern, but if handling manually you likely need to adjust your url or response.

### Why does `{ partial: true }` break a link I shared?

It always removes the layouts, so anybody opening the link only gets the fragment. Use `autoHtmxPartial` for URLs that can be opened directly.

### Why did my 404, 422 or 500 view not appear?

HTMX does not swap 4xx and 5xx responses by default. See [errors](/HTMX.md#errors) for how to change this.

### Do forms work if JavaScript is off?

Yes, if the form has a normal `action` and `method`. See [forms](/HTMX-EXAMPLES.md#forms).

### Can I trust HTMX request headers such  `HX-Request` or `HX-Target`?

Only use HTMX headers to determine what was requested. You should ensure authentication and authorisation is handled separately. 

## HTMX Types

### Why is there no autocomplete for `hx-get`?

TSX accepts any attribute with a dash in the name, but knows nothing about it. Add `import "tsx-express/htmx-jsx"` once in your app.

### Why is `hx-on:htmx:after-swap` a syntax error?

TSX only allows one colon in an attribute name. Use `hx-on--after-swap`. See [events](/HTMX.md#events).

### Can I write `hx-boost={true}`?

Yes. Preact renders a boolean true as a bare attribute, which HTMX treats as enabled. Prefer `hx-boost="true"` in views.

### Can I use typed-htmx?

Yes, but not with `tsx-express/htmx-jsx`. Use one or the other.
