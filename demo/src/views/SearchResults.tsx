import React, { ReactElement } from 'react'

import { SearchData } from '../search'


export default function SearchResults({ q, page, lastPage, results }: SearchData): ReactElement {

      const next = `/search?q=${encodeURIComponent(q)}&page=${page + 1}`

      return (
            <>
                  <ul className="mb-4">
                        {results.map((book) => (
                              <li key={book.id} className="py-2 border-b border-gray-300">{book.title}, {book.author}</li>
                        ))}
                  </ul>
                  <p className="text-sm">
                        Page {page} of {lastPage}
                        {page < lastPage && (
                              <a href={next} hx-get={next} hx-target="#results" hx-push-url="true" className="ml-4 underline">Next</a>
                        )}
                  </p>
            </>
      )
}
