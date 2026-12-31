

const MockLayoutGlobal =
 ({ children }: any) => { return React.createElement('body', { id: 'GLOBAL' }, children); };
 

import React, { ReactElement } from 'react'
import { IErrorViewProps, IViewProps } from 'src/ReactViews';

declare global {
      namespace Express {
          interface Locals {
              message: string;
          }
      }
  }

export const mockProps = { name: "Daniel" }

export function HelloWorld(): ReactElement {
      return (<div>Hello World</div>)
}


export function Layout1({children} : any): ReactElement {
      return (<div className="custom">{children}</div>)
}

export function LayoutGlobal({children} : any): ReactElement {
      return (<body>{children}</body>)
}

export function LayoutChild({children} : any): ReactElement {
      return (<section className="child">{children}</section>)
}



export function ViewLocals({locals} : IViewProps ): ReactElement {

      return (<div>{locals.message}</div>)
}

export interface Props {
      name: string
}
export function ViewProps({name} : Props ): ReactElement {
      return (<div>Hello {name}</div>)
}

export function ViewError({name} : Props ): ReactElement {
      throw new Error("Error rendering test view");
}

export function ViewNotFound({locals} : IViewProps ): ReactElement {
      return (<h1>Not found {locals.message}</h1>)
}

export function ViewErrorPage({error, locals} : IErrorViewProps ): ReactElement {
      return (<h1>{error.message} {locals.message}</h1>)
}
