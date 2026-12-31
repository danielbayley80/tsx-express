import express from 'express';
import { showNotFound, tsxExpress } from 'tsx-express';

/* Adds the HTMX attributes to TSX views. Types only, leave this out if you use typed-htmx */
import 'tsx-express/htmx-jsx';

import Layout1 from "./views/Layout1"
import Layout2 from "./views/Layout2"
import LayoutChild from "./views/LayoutChild"

import Detail1, { AddressViewProps } from "./views/Address"
import NotFound from "./views/NotFound"
import ResultCount from "./views/ResultCount"
import SearchPage from "./views/SearchPage"
import SearchResults from "./views/SearchResults"
import { generateRandomAddress } from './address';
import { findResults } from './search';
 

/* Locals are explicitly typed so we need to extend the locals type */
declare global {
      namespace Express {
            interface Locals {
                  title: string;
            }
      }
}

const port = 3000;
const app = express();

app.use(express.static('./src/public'))

/* Register tsxExpress with any options */
app.use(tsxExpress( { defaultLayout:Layout1, autoHtmxPartial:true } ))

/* 
      setReactLayout can be used to set both the main and child layout.
      this can be useful for using different layouts in particular parts of your 
      app, when users login, etc.
      This sets how the full page looks, HTMX still gets only the view.
*/
app.get('*', (req, res, next) => {
     // res.setReactLayouts(LayoutChild)
     next();
})


app.get('/', (req, res) => {
      res.locals.title= "Address Layout One"
      res.renderReact(Detail1)
})

/*
      Here we override the default layout with Layout2
*/
app.get('/layout2', (req, res) => {
      res.locals.title= "Address Layout Two"
      res.renderReact(Detail1, undefined,{layout:Layout2})
})

/*
      Here we return the detail view as a partial.
      This is handy for rendering partials for HTMX, including a direct visit.
      We'll also populate the view with a random address.
*/

app.get('/address', (req, res) => {
      const props : AddressViewProps = generateRandomAddress();
      res.renderReact(Detail1, props, {partial:true})
})

/*
      One URL that returns a page or fragments. 
      A shared link such as /search?q=the&page=2 has to work as a full page, so this
      does not use {partial:true}. autoHtmxPartial removes the layout for HTMX.
*/
app.get('/search', (req, res) => {
      const data = findResults(String(req.query.q ?? ''), Number(req.query.page ?? 1));

      // a direct visit, reload, boosted link or history restore needs the whole page
      if (!req.htmx.isPartial) {
            res.locals.title= "Search"
            return res.renderReact(SearchPage, data)
      }

      // a new search changes the results and the count, which is outside of the results element
      if (data.page === 1) {
            return res.renderReactFragments([
                  { view: SearchResults, props: data },
                  { view: ResultCount, props: { total: data.total, oob: true } },
            ])
      }

      // changing page only changes the results
      return res.renderReact(SearchResults, data)
})

/* Anything that did not match a route. This needs to be after the routes */
app.use((req, res, next) => {
      res.locals.title= "Page not found"
      next();
}, showNotFound(NotFound))

app.listen(port, () => {
      console.log(`Demo app listening on port ${port}`)
})


export default app;
