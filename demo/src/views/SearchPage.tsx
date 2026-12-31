import React, { ReactElement } from 'react'
import { IViewProps } from 'tsx-express'

import { SearchData } from '../search'
import ResultCount from './ResultCount'
import SearchResults from './SearchResults'


/* 
      The form has a normal action and method, so it still works without JavaScript.
      hx-history="false" makes the back button request the page again. The copy HTMX saves 
      does not include text typed into the search box.
*/
export default function SearchPage({ locals, ...data }: SearchData & Partial<IViewProps>): ReactElement {

      return (
            <section className="w-full bg-blue-100 p-4" hx-history="false">
                  <h2 className="mb-4">{locals?.title}</h2>
                  <form action="/search" method="get" hx-get="/search" hx-target="#results" hx-push-url="true" className="mb-4 flex">
                        <input type="search" name="q" aria-label="Search books" defaultValue={data.q}
                              className="shadow-sm bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 mr-2" />
                        <button type="submit"
                              className="text-white bg-green-700 hover:bg-green-800 focus:ring-4 focus:outline-none focus:ring-green-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center">Search</button>
                  </form>
                  <ResultCount total={data.total} />
                  <div id="results">
                        <SearchResults {...data} />
                  </div>
            </section>
      )
}
