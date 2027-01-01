# Using HTMX

[Guide](/component/README.md) | [Using HTMX](/HTMX.md) | [FAQ](/FAQ.md) | [Demo](/demo/README.md) | [Background](/BACKGROUND.md) | [Change log](/CHANGELOG.md)

- [Setup](#setup)
- [Full pages and partials](#full-pages-and-partials)
- [Reading the request](#reading-the-request)
- [Setting response headers](#setting-response-headers)
- [Returning several fragments](#returning-several-fragments)
- [Errors](#errors)
- [Types for HTMX attributes](#types-for-htmx-attributes)
- [Security](#security)

## Setup

Add HTMX in your master layout.

```tsx
<script src="https://unpkg.com/htmx.org@2.0.2"></script>
```

Then turn on `autoHtmxPartial`.

```typescript
app.use(tsxExpress({ defaultLayout: Layout1, autoHtmxPartial: true }));
```

This is off by default because it changes the HTML your routes return based on HTMX headers.

## Full pages and partials

With `autoHtmxPartial` on, the same route returns a full page or only the view.

| Request | Layouts |
| --- | --- |
| Opening the URL, a bookmark or a reload | Yes |
| HTMX request, such as `hx-get` | No |
| Boosted link or form, using `hx-boost` | Yes |
| HTMX history restore | Yes |

A boosted link replaces the whole body, so it needs the full page. A history restore is when the user goes back to a page that HTMX no longer has saved, so it needs the full page too.

As one URL now has two versions, tsx-express adds a `Vary` header for `HX-Request`, `HX-Boosted` and `HX-History-Restore-Request`. This stops a cache returning a partial where a full page was needed.

### Always returning a partial

Usually you will let `autoHtmxPartial` decide whether layouts should be returned or not, but you can also force the removal of layouts should you need to using `{ partial: true }` and `res.setReactPartial()`.

```typescript
app.get('/address', showView(AddressView, { partial: true }));
```

If a boosted or history restore request is rendered this way, you will see a warning in the console as it is likely HTMX expected a full page.

### Changing the layouts

You can change the default layouts using `res.setReactLayouts` which can be useful when you want to present a different view based on some condition, such as a user being logged in.

The `autoHtmxPartial` will still work as before and remove the layout if required.

```typescript
app.use((req, res, next) => {
      if (res.locals.isAuthenticated) {
            res.setReactLayouts(AccountLayout, MainLayout);
      }
      next();
});
```

### Always returning the full page

To force a route to return its layouts to HTMX as well, use `{ partial: false }`. You can also set the `layout` or `childLayout` too, otherwise it uses the ones already set.

```typescript
app.get('/report', showView(ReportView, { partial: false }));
```

What you set on the route has the final say :

| Route option | HTMX partial request | Opening the URL |
| --- | --- | --- |
| Not set | Only the view | Full page |
| `{ partial: true }` | Only the view | Only the view |
| `{ partial: false }` | Full page | Full page |

## Returning several fragments

`res.renderReactFragments()` renders several views into one response.

```typescript
res.renderReactFragments([
      { view: SearchResults, props: data },
      { view: ResultCount, props: { total: data.total, oob: true } },
]);
```

HTMX swaps the first into the target as normal. The others need an `id` and `hx-swap-oob="true"`, so that HTMX swaps them into the element with the same id. This is called an out of band swap.

Fragments are rendered without layouts. An item can have its own `options` if it needs one, such as `{ layout: CardLayout, childLayout: NoLayout }`.

Only use this for HTMX. Somebody opening the URL directly should get a page. The [search example](/HTMX-EXAMPLES.md#search-and-paging) shows both.

## Errors

By default HTMX does not swap a 4xx or 5xx response, so the user sees nothing change. This applies to your validation errors, and to the views from `showNotFound` and `reactErrorHandler`. They are still shown when the URL is opened directly.

For validation, keep the 422 status and tell HTMX to swap it. Add this to the `<head>` of your layout.

```tsx
const htmxConfig = JSON.stringify({
      responseHandling: [
            { code: '204', swap: false },
            { code: '[23]..', swap: true },
            { code: '422', swap: true },
            { code: '[45]..', swap: false, error: true },
            { code: '...', swap: true },
      ],
});

<meta name="htmx-config" content={htmxConfig} />
```

This replaces the default list, and the first match is used, so 422 needs to be before `[45]..`.

You could also return a 200 with the form errors. It needs no configuration, but the status no longer says that the request failed.

For anything else, listen for `htmx:responseError` in the browser and show a message.

tsx-express never changes your status codes.

## Reading the request

We've now added `req.htmx` to assist with application logic. Use `isPartial` when choosing a page or a fragment, as `isHtmx` is also true for boosted and history restore requests.

| `req.htmx` | |
| --- | --- |
| `isHtmx` | The request came from HTMX |
| `isPartial` | HTMX wants part of a page. It is not boosted or a history restore |
| `isBoosted` | The request came from an `hx-boost` link or form |
| `isHistoryRestore` | HTMX is restoring a page from the history |
| `target` | The id of the target element |
| `trigger` | The id of the element that made the request |
| `triggerName` | The name of the element that made the request |
| `currentUrl` | The URL in the browser |
| `prompt` | The text entered for `hx-prompt` |

The last five are `undefined` when HTMX does not send them. `target` and `trigger` only have a value if the element has an id.

Most routes do not need `target` or `trigger` (or other properties), but they can help with processing logic.

```typescript
app.get('/orders', (req, res) => {
      const orders = getOrders();
      if (req.htmx.isPartial && req.htmx.target === 'order-summary') {
            return res.renderReact(OrderSummary, { orders });
      }
      res.renderReact(OrdersPage, { orders });
});
```

## Setting response headers

These only set a header, so you still need to render a view or end the response.

| `res.htmx` | |
| --- | --- |
| `redirect(url)` | Go to another page, with a full page load |
| `refresh()` | Reload the page |
| `location(url)` | Go to another page without a full page load. Also accepts an object with a `path`, `target`, etc. |
| `pushUrl(url)` | Add a URL to the browser history. Use `false` to prevent it |
| `replaceUrl(url)` | Replace the current URL. Use `false` to prevent it |
| `retarget(selector)` | Swap into a different element |
| `reswap(style)` | Use a different `hx-swap` |
| `reselect(selector)` | Choose which part of the response to use |
| `trigger(event)` | Trigger an event in the browser |
| `triggerAfterSwap(event)` | Trigger an event after the swap |
| `triggerAfterSettle(event)` | Trigger an event after the swap has settled |

The trigger methods take an event name, or an object if you want to include details.

```typescript
res.htmx.trigger('saved');
res.htmx.trigger({ saved: { id: 1 }, closeDialog: true });
```

Each call replaces the previous value for that header. To trigger several events, pass them in one object.

HTMX does not read these headers from a 3xx response, so do not combine them with `res.redirect()`.

```typescript
res.htmx.redirect('/login');
res.end();
```

## Types for HTMX attributes

TSX accepts `hx-*` attributes without any setup, but does not check them. For autocomplete and checking, you can optionally import the types once in your app.

```typescript
import "tsx-express/htmx-jsx";
```

### Prefer strings

String values are the form to use in views.

```tsx
<div hx-boost="true">   // works
<div hx-boost={true}>   // Preact renders a bare hx-boost attribute
<div hx-boost>          // Preact renders a bare hx-boost attribute
```

HTMX treats a bare attribute as enabled. With the types on, boolean values are accepted.

### Events

TSX allows one colon in an attribute name. `hx-on:click` is fine, but `hx-on:htmx:after-swap` is a syntax error. HTMX has another form for its own events, which uses dashes.

```tsx
<button hx-on:click="toggleMenu()">Menu</button>
<div id="results" hx-on--after-swap="highlight(this)"></div>
```

`hx-on--after-swap` is short for `hx-on-htmx-after-swap`. HTMX triggers this event on the target, so add it to the target and not to the button that made the request. Use `hx-on--after-request` for the button.

### typed-htmx

[typed-htmx](https://github.com/Desdaemon/typed-htmx) is a separate 3rd party package with more complete types, including HTMX extensions. If you use it, do not import `tsx-express/htmx-jsx`, as both add the same attributes.

## Security note

HTMX headers are normal request headers, and anybody can send or edit them. You can safely use them to determine what to render, but authentication and authorisation checks should be done first to determine if the user should be able to render the content.

 ## Examples

 There are also some [examples](/HTMX-EXAMPLES.md), including search and paging, forms and page titles.