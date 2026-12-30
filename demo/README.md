 
 # React Views for Express

A simple React view engine for Express 

## Demo Project

In the repo there is a simple demo project using express, tailwind, tsx-express and HTMX.

 ![Demo app](/resources/demo.webp)

 To start the project do so from the `demo` folder :
 
```console {:copy}
npm run dev
```

> **NOTE** - The demo project references the local component not the npm package.

Firstly there is some basic setup along with the React views setup. In this example we're setting a default layout, enabling HTMX partial autodetection, and using no child layout.

```typescript {:copy}
app.use(tsxExpress( { defaultLayout:Layout1, autoHtmxPartial:true } ))
```

A generic route can still use `setReactLayouts` to add a child layout. It accepts both child and main layout. Because this runs after `tsxExpress`, it can also override `autoHtmxPartial`.

In this example it can apply a child layout, or it could be used based on a particular path, if a user is logged in etc.

```typescript {:copy}
app.get('*', (req, res, next) => {
      // res.setReactLayouts(LayoutChild)
      next();
})
```

The default home route then renders the `Detail1` view.

```typescript {:copy}
app.get('/', (req, res) => {
      res.locals.title= "Address Layout One"
      res.renderReact(Detail1)
})
```

There is also a route that shows how to apply another layout at the route level

```typescript {:copy}
app.get('/layout2', (req, res) => {
      res.locals.title= "Address Layout Two"
      res.renderReact(Detail1, undefined,{layout:Layout2})
})
```

Finally there is an address route that responds with the address view as a partial. This is so the content can be loaded in an HTML element by HTMX without the layouts, including if the route is opened directly.

```typescript {:copy}
app.get('/address', (req, res) => {
      const props : AddressViewProps = generateRandomAddress();
      res.renderReact(Detail1, props, {partial:true})
})
```

When the `get address` button is clicked, HTMX calls the `address` route and a populated html form is returned. With `autoHtmxPartial` enabled, an HTMX request to a normal route such as `/` would also return the view without the layout.




[version]: https://badgen.net/github/tag/danielbayley80/tsx-express?label=Version&color=0f6bff
[license]: https://badgen.net/github/license/danielbayley80/tsx-express?label=License&color=0f6bff