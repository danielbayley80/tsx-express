import path from 'path';
import ts from 'typescript';

const root = path.resolve(__dirname, '../..');
const fileName = path.join(root, 'src/test/virtual.tsx');

const options: ts.CompilerOptions = {
      ...ts.parseJsonConfigFileContent(ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile).config, ts.sys, root).options,
      composite: false,
      declaration: false,
      declarationDir: undefined,
      declarationMap: false,
      noEmit: true,
      types: [],
};

/**
 * Type checks a TSX file held in memory, returning any error messages.
 */
function check(code: string): string[] {
      const source = `import React from 'react';\n${code}`;
      const host = ts.createCompilerHost(options);
      const { fileExists, readFile, getSourceFile } = host;
      host.fileExists = (name) => name === fileName || fileExists(name);
      host.readFile = (name) => name === fileName ? source : readFile(name);
      host.getSourceFile = (name, version, ...rest) => (
            name === fileName ? ts.createSourceFile(name, source, version, true) : getSourceFile(name, version, ...rest)
      );
      const program = ts.createProgram([fileName], options, host);
      return ts.getPreEmitDiagnostics(program).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n'));
}

jest.setTimeout(60000);

describe('ReactResponseOptions', () => {
      const setup = `
            import { NoLayout, ReactResponseOptions } from '../ReactViews';
            const Layout = ({ children }: any) => <div>{children}</div>;
      `;

      it('should accept either a partial or layouts', () => {
            expect(check(`${setup}
                  export const options: ReactResponseOptions[] = [
                        {},
                        { partial: true },
                        { partial: false, layout: Layout },
                        { layout: Layout, childLayout: NoLayout },
                  ];
            `)).toEqual([]);
      });

      it.each(['layout', 'childLayout'])('should reject partial with %s', (name) => {
            expect(check(`${setup}
                  export const options: ReactResponseOptions = { partial: true, ${name}: Layout };
            `)).toEqual([expect.stringContaining(`'${name}' does not exist in type 'ReactPartialOptions'`)]);
      });
});

describe('renderReactFragments', () => {
      const setup = `
            import { Response } from 'express';
            import '../ReactViews';
            const Name = ({ name }: { name: string }) => <p>{name}</p>;
            const Total = ({ total }: { total: number }) => <p>{total}</p>;
      `;

      it('should type the properties of each view', () => {
            expect(check(`${setup}
                  export const render = (res: Response) => res.renderReactFragments([
                        { view: Name, props: { name: 'a' } },
                        { view: Total, props: { total: 1 }, options: { partial: true } },
                  ]);
            `)).toEqual([]);

            expect(check(`${setup}
                  export const render = (res: Response) => res.renderReactFragments([
                        { view: Name, props: { name: 'a' } },
                        { view: Total, props: { total: 'one' } },
                  ]);
            `)).not.toEqual([]);
      });
});

describe('htmx-jsx', () => {
      const enable = `import '../htmx-jsx';`;

      it('should accept HTMX attributes', () => {
            expect(check(`${enable}
                  export const view = (
                        <form action="/search" hx-get="/search" hx-target="closest section" hx-swap="outerHTML" hx-boost="true"
                              hx-trigger="submit, input changed delay:300ms" hx-push-url="/search" hx-preserve="">
                              <p hx-swap="innerHTML swap:200ms" hx-swap-oob="beforeend:#list" hx-target="#results" />
                              <button hx-on:click="go()" hx-on:my-event="go()" hx-on--after-swap="go()" hx-on-htmx-after-swap="go()"
                                    {...{ 'hx-on:htmx:after-swap': 'go()' }} />
                        </form>
                  );
            `)).toEqual([]);
      });

      // Preact renders a boolean true as a bare attribute, which HTMX treats as enabled.
      it('should accept boolean HTMX attributes', () => {
            expect(check(`${enable} export const view = <div hx-boost={true} hx-preserve />;`)).toEqual([]);
      });

      it.each([
            'hx-boost="yes"',
            'hx-swap={1}',
            'hx-on:click={() => {}}',
            'hx-on--after-swap={() => {}}',
      ])('should reject %s', (attribute) => {
            expect(check(`${enable} export const view = <div ${attribute} />;`)).not.toEqual([]);
      });

      // TSX does not check names it does not know if they contain a hyphen, but objects are checked.
      it('should check custom events in an object', () => {
            const setup = `import type { HtmxAttributes } from '../htmx-jsx';`;
            expect(check(`${setup} export const events: HtmxAttributes = { 'hx-on:my-event': 'go()' };`)).toEqual([]);
            expect(check(`${setup} export const events: HtmxAttributes = { 'hx-on:my-event': () => {} };`)).not.toEqual([]);
      });

      it('should only apply when it is imported', () => {
            expect(check(`import '../ReactViews'; export const view = <div hx-boost="yes" hx-get={1} />;`)).toEqual([]);
      });
});
