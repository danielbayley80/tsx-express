import React, { ReactElement } from 'react'


export interface ResultCountProps {
      total: number;
      oob?: boolean;
}

/* With oob set, HTMX swaps this into the element with the same id rather than the target */
export default function ResultCount({ total, oob }: ResultCountProps): ReactElement {

      return (
            <p id="result-count" className="mb-4 text-sm" hx-swap-oob={oob ? "true" : undefined}>
                  {total} {total === 1 ? "result" : "results"}
            </p>
      )
}
