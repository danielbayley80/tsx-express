# Background

[Guide](/component/README.md) | [Using HTMX](/HTMX.md) | [FAQ](/FAQ.md) | [Demo](/demo/README.md) | [Background](/BACKGROUND.md) | [Change log](/CHANGELOG.md)

I prefer an old school approach to websites, where the server is responsible for state management and serves up HTML content with a sprinkling of interactivity added on the front end. I also like type safety, intellisense, etc. More recently I've been using HTMX and looking for a new view engine. I've used Handlebars, ejs, etc. but none really fit the bill.

My main design goals were :

- Similar approach as HBS / EJS
- Specify a default / global master layout
- Be able to override this at the route level
- Pass a view at the route level
- Automatically expose locals to the view
- Pass custom properties to the view 
- Strongly typed where possible

Enter tsx-express, a simple Preact view engine for express. Views can keep the React style through Preact's compatibility build.

## Where HTMX fits in

tsx-express was never intended to be specific to HTMX, and you can use it without. Layouts, views, locals and error pages all work the same either way.

But I was using HTMX more, and the two do go well together. HTMX asks the server for HTML, and often wants part of a page rather than all of it. A traditional view engine renders one view in one layout, and with my increased use of HTMX, I added support for partials, fragments and HTMX request and response properties and helpers.

## What it does not do

It is intentionally kept as a simple view engine, similar to other view engines. Contexts, hydration, streaming and async server components are not implemented.
