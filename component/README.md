 
# React Views for Express

A simple React view engine for Express 

[![][version]](https://www.npmjs.com/package/tsx-express)

## Background

I prefer old school approach to websites, where the server is responsible for state management and serves up HTML content with a sprinkling of interactivity added on the front end. I also like type safety, intellisense, etc. More recently I've been using HTMX and looking for a new view engine. I've used Handlebars, ejs, etc. but none really fit the bill. 

My main design goals were :

- Similar approach as HBS / EJS
- Specify a default / global master layout
- Be able to override this at the route level
- Pass a view at the route level
- Automatically expose locals to the view
- Pass custom properties to the view 
- Strongly typed where possible

Enter tsx-express, a simple React view engine for express. 

> **DISCLAIMER** - I am not a professional developer, this is a side/weekend project.

Contexts and other features are not implemented to keep this as a simple view engine, similar to other view engines.

## Getting started

Setup is pretty easy. 

You'll need `express`, `react` and `tsx-express`.

```console {:copy}
npm i tsx-express
```

## App setup

Setup express as normal and use `tsxExpress` middleware method in your main application file passing in  optional `ReactGlobalOptions` options. ReactGlobalOptions allows you to specify a default layout, a child layout, and optional HTMX partial autodetection.

```typescript {:copy}
import express from 'express';
import {  tsxExpress } from 'tsx-express';
import Layout1 from "../views/layouts/Layout1"

const app = express();

app.use(tsxExpress( { defaultLayout:Layout1 } ));
```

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

![typed renderReact method](/resources/renderReactMethod.webp)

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

If you want to render a view as a partial, you can pass `{ partial: true }`. This strips both the layout and child layout for that render.

```typescript {:copy}
import MyView from "../views/MyView"

app.get('/fragment', (req, res) => {
      res.renderReact(MyView, undefined, { partial: true });
})
```

## Overriding layouts

Additional `setReactLayouts` method on the response object allows you to set the layout and child layout.

This is handy for use elsewhere in your application when you might want to override layouts based on some other criteria. For example, for areas of an application, if a user is logged in, etc.

```typescript {:copy}
app.get('*', (req, res, next) => {
      if (res.locals.isAuthenticated) {
            res.setReactLayouts( NewChildLayout, MainLayout);
      }
      next();
})
```

`setReactPartial()` marks the current response as a partial by removing both the layout and child layout. Later middleware or a route can still call this, or restore layouts with `setReactLayouts()`.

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
      <>

      </>
      )
}
```

## Show view helper

The `showView` helper method makes it quick and easy to render a view when making a simple get request where only locals are required.

```typescript {:copy}
import MyView from "../views/MyView"

const router = express.Router();
                      
router.get('/myPage', showView(MyView));  

```


## HTMX Tip

When using HTMX it can be useful to render a route with and without layouts so it can be loaded directly or from an HTMX request.

Direct support is now available through `ReactGlobalOptions`:

```typescript {:copy}
app.use(tsxExpress({
  defaultLayout: Layout1,
  autoHtmxPartial: true,
}));
```

When `autoHtmxPartial` is enabled, HTMX requests are rendered without the default layout or child layout. Boosted requests and history restore requests still receive the full layout.

`autoHtmxPartial` is applied when `tsxExpress` handles the request. Register `tsxExpress` first. After that, a global `*` handler or an individual route can still override the layouts with `setReactLayouts()`, `setReactPartial()`, or the options passed to `renderReact()`.

```typescript {:copy}
app.use(tsxExpress({
  defaultLayout: Layout1,
  autoHtmxPartial: true,
}));

// swap out views glovbally based on some criteria
app.get("*", (req, res, next) => {
  if (res.locals.isAuthenticated) {
    res.setReactLayouts(NewChildLayout, MainLayout);
  }
  next();
});

// render partial globally based on some criteria
app.get("*", (req, res, next) => {
   if (req.headers["some-header"]) {
      res.setReactPartial();
   }
  next();
});
```

You can still mark a single route as a partial or update layouts as needed:

```typescript {:copy}
app.get('/address', (req, res) => {
      res.renderReact(MyView, undefined, { partial: true });
})

// or 

app.get('/address', (req, res) => {
      res.setReactPartial();
      res.renderReact(MyView);
})

```
 

[version]: https://badgen.net/github/tag/danielbayley80/tsx-express?label=Version&color=0f6bff
[license]: https://badgen.net/github/license/danielbayley80/tsx-express?label=License&color=0f6bff