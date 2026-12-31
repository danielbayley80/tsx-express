import React, { ReactElement } from 'react'


export interface HeaderViewProps {
      title: string;
      color: string;

}


export default function View({ title, color }: HeaderViewProps): ReactElement {

      const css: string = `${color} w-full mb-4 p-4`

      return (
            <>
                  <header className={css}>
                        <div className='max-w-sm mx-auto bg-base-200 text-white text-xl'>
                              TSX-EXPRESS DEMO
                              <nav className='mt-2 text-base'>
                                    <a href="/" className='mr-4 underline text-white hover:text-blue-200'>Address</a>
                                    <a href="/search" className='underline text-white hover:text-blue-200'>Search</a>
                              </nav>
                        </div>
                  </header>


            </>
      )
}
