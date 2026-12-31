import React, { ReactElement } from 'react'
import { IViewProps } from 'tsx-express'


export default function NotFound({ locals }: IViewProps): ReactElement {

      return (
            <section className="w-full bg-blue-100 p-4">
                  <h2 className="mb-4">{locals.title}</h2>
                  <a href="/" className="underline">Back to the address demo</a>
            </section>
      )
}
