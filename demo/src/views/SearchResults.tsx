import React, { ReactElement } from 'react'

import { SearchData } from '../search'


export default function SearchResults({ q, page, lastPage, results }: SearchData): ReactElement {

      const pageUrl = (n: number) => `/search?q=${encodeURIComponent(q)}&page=${n}`

      return (
            <>
                  <ul className="mb-4">
                        {results.map((book) => (
                              <li key={book.id} className="py-2 border-b border-gray-300">{book.title}, {book.author}</li>
                        ))}
                  </ul>
                  <p className="text-sm">
                        Page {page} of {lastPage}
                        {page > 1 && (
                              <a href={pageUrl(page - 1)} hx-get={pageUrl(page - 1)} hx-target="#results" hx-push-url="true" className="ml-4 underline">Previous</a>
                        )}
                        {page < lastPage && (
                              <a href={pageUrl(page + 1)} hx-get={pageUrl(page + 1)} hx-target="#results" hx-push-url="true" className="ml-4 underline">Next</a>
                        )}
                  </p>
            </>
      )
}
