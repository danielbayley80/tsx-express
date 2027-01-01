# Preact Views for Express

A simple Preact view engine for Express (with HTMX support)

[![][version]](https://www.npmjs.com/package/tsx-express)

[Guide](https://github.com/danielbayley80/tsx-express/blob/master/component/README.md) | [Using HTMX](https://github.com/danielbayley80/tsx-express/blob/master/HTMX.md) | [FAQ](https://github.com/danielbayley80/tsx-express/blob/master/FAQ.md) | [Demo](https://github.com/danielbayley80/tsx-express/blob/master/demo/README.md) | [Background](https://github.com/danielbayley80/tsx-express/blob/master/BACKGROUND.md) | [Change log](https://github.com/danielbayley80/tsx-express/blob/master/CHANGELOG.md)

This is the full guide to using tsx-express as a view engine. It renders React (Preact) components on the server and sends plain HTML, in the same way you would use Handlebars or EJS. 

Views can use the React style, with `import React from 'react'` and `className`, when `react` is aliased to Preact.

- [Getting started](#getting-started)
- [App setup](#app-setup)
- [Route setup](#route-setup)
- [Overriding layouts](#overriding-layouts)
- [Layouts](#layouts)
- [Views](#views)
- [Show view helper](#show-view-helper)
- [Not found and error views](#not-found-and-error-views)
- [HTMX](#htmx)

## Getting started

You'll need `express`, `preact` and `tsx-express`:

`preact` is a peer dependency, so your app and tsx-express share one copy of Preact. Preact 11.3 is supported.

```console {:copy}
npm i tsx-express express preact
```

For TypeScript and express types: 

```console {:copy}
npm i -D typescript @types/express
```

For TypeScript you'll also need `"jsx": "react"` in your `tsconfig.json`.

```json
{
      "compilerOptions": {
            "jsx": "react",
            "skipLibCheck": true,
            "baseUrl": "./"
      }
}
```
 
### Preact React compatibility

The documentation and demo keep React imports by mapping `react` and `react-dom` to Preact.

In `package.json`, these aliases make `import React from 'react'` load Preact when the app runs:

```json
{
      "dependencies": {
            "react": "npm:@preact/compat",
            "react-dom": "npm:@preact/compat"
      }
}
```

For React TypeScript compatibility, update `tsconfig.json`:

```json
{
      "compilerOptions": {
            "jsx": "react",
            "skipLibCheck": true,
            "baseUrl": "./",
            "paths": {
                  "react": ["./node_modules/preact/compat/"],
                  "react/jsx-runtime": ["./node_modules/preact/jsx-runtime"],
                  "react-dom": ["./node_modules/preact/compat/"],
                  "react-dom/*": ["./node_modules/preact/compat/*"]
            }
      }
}
```

These paths tell TypeScript to treat `react` and `react-dom` as Preact's compatibility types, so views can keep `import React from 'react'`, `ReactElement`, and JSX checking.  

## App setup

Setup express as normal and use `tsxExpress` middleware method in your main application file passing in optional `ReactGlobalOptions`. Register it before your routes.

```typescript {:copy}
import express from 'express';
import {  tsxExpress } from 'tsx-express';
import Layout1 from "../views/layouts/Layout1"

const app = express();

app.use(tsxExpress( { defaultLayout:Layout1 } ));
```

| Option | Default | |
| --- | --- | --- |
| `defaultLayout` | none | Main layout for every view |
| `defaultChildLayout` | none | Layout rendered inside the main layout |
| `doctype` | `<!DOCTYPE html>` | Added before the main layout. Use another string, or `false` to turn it off |
| `autoHtmxPartial` | `false` | Remove layouts when HTMX asks for a partial |

JSX has no way of writing a doctype, so tsx-express adds it for you. 

## Route setup

In your express routes you then call the `renderReact` method, passing in your view component, any `properties` you want to pass to the view, and optionally response `options` (ReactResponseOptions).

```typescript {:copy}
import MyView from "../views/MyView"

app.get('/', (req, res, next) => {
      const options : ReactResponseOptions = {}
      const properties : any = {}
      res.renderReact(MyView, properties, options )
})

```

You'll notice that your properties are strongly typed according to your view.

![typed renderReact method](https://raw.githubusercontent.com/danielbayley80/tsx-express/master/resources/renderReactMethod.webp)

If you want to override the default layout or child layout at the route level you can pass in `ReactResponseOptions`.

```typescript {:copy}
import Layout2 from "../views/layouts/Layout2"
import MyView from "../views/MyView"

app.get('/', (req, res, next) => {
      const properties : any = {}
      res.renderReact(MyView, properties, {layout:Layout2} );
})
```

If you want to remove a layout at the route level you can use the `NoLayout` value.

```typescript {:copy}
import { NoLayout } from 'tsx-express'
import MyView from "../views/MyView"

app.get('/', (req, res, next) => {
      const properties : any = {}
      res.renderReact(MyView, properties, {layout:NoLayout} );
})
```

### Partials

If you want to render a view as a partial, you can pass `{ partial: true }`. This strips both the layout and child layout for that render.

```typescript {:copy}
import MyView from "../views/MyView"

app.get('/fragment', (req, res) => {
      res.renderReact(MyView, undefined, { partial: true });
})
```

Only use this when the route should always return a partial.

The options are either `{ partial: true }` or you can set the layouts with `{ layout, childLayout }`. 

Use `{ partial: false }` to always return the layouts. This overrides `setReactPartial()` and `autoHtmxPartial`.

### Status codes

Set these as you normally would in Express.

```typescript {:copy}
res.status(422).renderReact(FormView, { errors });
```

## Overriding layouts

The `setReactLayouts` method on the response object allows you to set the layouts.

This is handy for use elsewhere in your application. For example, if you want to change the layout when a user is logged in.

```typescript {:copy}
app.get('*', (req, res, next) => {
      if (res.locals.isAuthenticated) {
            res.setReactLayouts( NewChildLayout, MainLayout);
      }
      next();
})
```

You can also use `setReactPartial()` to mark the current response as a partial. 

Later middleware or a route can still call this, or restore layouts with `setReactLayouts()`. Anything set in the `renderReact` options overrides both.

```typescript {:copy}
app.get('/fragment', (req, res) => {
      res.setReactPartial();
      res.renderReact(MyView);
})
```

## Layouts 

Your layouts will need a `locals` and `children` property. You can omit `locals` if you do not need them in your layout, but views will not render without a `children` element. You can extend the `ILayoutProps` interface or create your own. You do not need to set locals/children values as they are passed by the view engine.

```typescript {:copy}
export default function MyLayout({ children, locals }: ILayoutProps): ReactElement {
      return (
      <>
            {children}
      </>
      )
}
```

Note that locals are also typed and need to be defined or you'll get a "Property 'message does not exist" error. You can extend locals as follows :

```typescript {:copy}
declare global {
      namespace Express {
          interface Locals {
              yourProperty: string;
          }
      }
  }
```

## Views

Similarly you may want to pass locals to your views. Again you can use the `IViewProps` interface, extend this, or create your own.

```typescript {:copy}
export default function MyView({ locals }: IViewProps): ReactElement {
      return (
      <h1>{locals.title}</h1>
      )
}
```

If a view has its own properties as well as locals, use `Partial<IViewProps>`. Otherwise TypeScript expects you to pass the locals to `renderReact` yourself.

```typescript {:copy}
export default function MyView({ name, locals }: { name: string } & Partial<IViewProps>): ReactElement {
      return (
      <h1>{locals?.title} {name}</h1>
      )
}
```

## Show view helper

The `showView` helper method makes it quick and easy to render a view when making a simple get request where only locals are required.

```typescript {:copy}
import { NoLayout, showView } from 'tsx-express'

const router = express.Router();

router.get('/about', showView(AboutView));
```

It takes the same options as `renderReact`, so you can change the layouts or return a partial.

```typescript {:copy}
router.get('/help', showView(HelpView, { layout: Layout2 }));
router.get('/print', showView(PrintView, { childLayout: NoLayout }));
router.get('/menu', showView(MenuView, { partial: true }));
```

If the view needs anything from the request, use `renderReact` instead.

## Not found and error views

`showNotFound` renders a view with a 404 status. `reactErrorHandler` renders a view when a route or another view throws. Add them after all of your routes, in this order.

```typescript {:copy}
import { NextFunction, Request, Response } from 'express';
import { reactErrorHandler, showNotFound, tsxExpress } from 'tsx-express'

app.use(tsxExpress({ defaultLayout: Layout1 }));

// ... your routes

app.use(showNotFound(NotFoundView));

app.use((error: any, req: Request, res: Response, next: NextFunction) => {
      console.error(error);
      next(error);
});
app.use(reactErrorHandler(ErrorView));
```

Express only logs an error when nothing else handles it, which is why this example logs it first.

The error view is passed the `error` along with locals. Avoid showing `error.message` or `error.stack` to your users, as they can give away details of your application.

```typescript {:copy}
import { IErrorViewProps } from 'tsx-express'

export default function ErrorView({ error, locals }: IErrorViewProps): ReactElement {
      return (
      <h1>Sorry, something went wrong</h1>
      )
}
```

The status is 500, unless you had already set an error status or the error has its own, such as the 400 from `express.json()`. If the error view throws too, that error goes to the next Express error handler.

In Express 4, errors in an `async` route need to be passed to `next(error)`.

## HTMX

tsx-express works well with [HTMX](https://htmx.org), where one URL often needs to return a full page or just part of it. Load HTMX in your layout and turn on `autoHtmxPartial`.

```typescript {:copy}
app.use(tsxExpress({ defaultLayout: Layout1, autoHtmxPartial: true }));

// a full page in the browser, only the view for an HTMX request
app.get('/news', showView(NewsView));
```

This works with any layout, including those set with `setReactLayouts()` or on the route. To send the layouts to HTMX as well, use `{ partial: false }` on the route.

There is also :

- `req.htmx` to read the HTMX request, such as `req.htmx.isPartial`
- `res.htmx` to set HTMX response headers, such as `res.htmx.trigger('saved')`
- `res.renderReactFragments()` to return several views in one response
- `import "tsx-express/htmx-jsx"` to add types for the `hx-*` attributes

See [Using HTMX](https://github.com/danielbayley80/tsx-express/blob/master/HTMX.md) for the full guide, and [HTMX examples](https://github.com/danielbayley80/tsx-express/blob/master/HTMX-EXAMPLES.md) for search and paging, forms and more.

[version]: https://badgen.net/github/tag/danielbayley80/tsx-express?label=Version&color=0f6bff
