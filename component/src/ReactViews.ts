import { Express, NextFunction, Request, Response } from 'express';
import React from 'preact/compat';
import { renderToStaticMarkup } from 'preact-render-to-string';
import { getHtmxRequest, getHtmxResponse, HtmxRequest, HtmxResponse } from './htmx';

export type { HtmxLocation, HtmxRequest, HtmxResponse, HtmxSwap, HtmxSwapStyle, HtmxTrigger } from './htmx';

export type ReactComponent<P = any> = React.FC<P> | React.MemoExoticComponent<React.FC<P>> | React.ForwardRefExoticComponent<P>;

export type ReactLayout<P = any> = ReactComponent<P> | NoLayout;

declare global {
      namespace Express {
            interface Request {
                  htmx: HtmxRequest;
            }
            interface Response {
                  htmx: HtmxResponse;
                  renderReact: <P>(component: ReactComponent<P>, props?: P, options?: ReactResponseOptions) => void;
                  renderReactFragments: <P extends unknown[]>(fragments: readonly [...{ [K in keyof P]: ReactFragmentView<P[K]> }]) => void;
                  setReactLayouts: <P>(childLayout?: ReactLayout, layout?: ReactLayout) => void;
                  setReactPartial: () => void;
                  reactLayouts: {
                        layout?: ReactLayout;
                        childLayout?: ReactLayout;
                  };
            }
      }
}

export interface ILayoutProps {
      children: React.ReactNode;
      locals: Express.Locals;
}

export interface IViewProps {
      locals: Express.Locals;
}

/**
 * Properties passed to the view used by reactErrorHandler
 */
export interface IErrorViewProps extends IViewProps {
      error: any;
}

/**
 * Indicates not to use a layout on this request
 */
export const NoLayout = "noLayout";
export type NoLayout = typeof NoLayout;

/**
 * Global options for every request.
 */
export interface ReactGlobalOptions {
      defaultLayout?: ReactLayout;       // adds a default layout to all requests.
      defaultChildLayout?: ReactLayout;       // adds a default layout to all requests.
      autoHtmxPartial?: boolean;         // strip layouts for HTMX partial requests, unless a render sets partial: false.
      doctype?: string | false;          // added before the main layout. Defaults to <!DOCTYPE html>.
}

const DEFAULT_DOCTYPE = '<!DOCTYPE html>';

/**
 * Options applied per requesting on rendering.
 */
export type ReactResponseOptions = ReactPartialOptions | ReactLayoutOptions;

/**
 * Always render a fragment, without either layout.
 */
export type ReactPartialOptions = {
      partial: true;
}

/**
 * Choose the layouts for this render, with either a layout or NoLayout to remove the default.
 * With autoHtmxPartial on, an HTMX partial request still leaves them out unless partial is false.
 */
export type ReactLayoutOptions = {
      partial?: false;                   // always use the layouts, whatever was set earlier.
      layout?: ReactComponent<any> | NoLayout;
      childLayout?: ReactComponent<any> | NoLayout;
}

/**
 * A view rendered by renderReactFragments. Rendered as a partial unless it has its own options.
 */
export interface ReactFragmentView<P = any> {
      view: ReactComponent<P>;
      props?: P;
      options?: ReactResponseOptions;
}

/**
 * Register the renderReact function
 */

export function tsxExpress(options?: ReactGlobalOptions) {

      const defaults = { ...options };

      return (req: Request, res: Response, next: NextFunction) => {
            const state: RenderState = { isAutoPartial: false, doctype: defaults.doctype };

            // Add methods to the response object

            res.reactLayouts = {
                  layout: defaults.defaultLayout,
                  childLayout: defaults.defaultChildLayout,
            };
            res.setReactLayouts = (childLayout, layout) => {
                  for (const layouts of [res.reactLayouts, state.removedLayouts]) {
                        if (layouts && childLayout) layouts.childLayout = childLayout;
                        if (layouts && layout) layouts.layout = layout;
                  }
            };
            res.setReactPartial = () => {
                  state.removedLayouts ??= { ...res.reactLayouts };
                  res.reactLayouts.layout = NoLayout;
                  res.reactLayouts.childLayout = NoLayout;
            };

            req.htmx = getHtmxRequest(req);
            res.htmx = getHtmxResponse(req, res);

            if (defaults.autoHtmxPartial) {
                  // the same URL can now return a page or a fragment, so caches need to keep them apart.
                  res.vary('HX-Request, HX-Boosted, HX-History-Restore-Request');
                  state.isAutoPartial = req.htmx.isPartial;
            }

            res.renderReact = getRenderReact(req, res, next, state);
            res.renderReactFragments = getRenderReactFragments(req, res, next, state);
            next(); // Proceed to the next middleware
      };
}

/**
 * Internal state for one request
 */
interface RenderState {
      isAutoPartial: boolean;                       // autoHtmxPartial applies to this request.
      removedLayouts?: Response['reactLayouts'];    // kept by setReactPartial, so partial: false can use them.
      doctype?: string | false;
}

/**
 * Sets up the render function
 */
function getRenderReact(req: Request, res: Response, next: NextFunction, state: RenderState) {
      return (
            component: ReactComponent<any>,
            props?: any,
            responseOptions?: ReactResponseOptions
      ) => {
            try {
                  // layouts only say how a full page looks. partial: false is needed to send one to HTMX.
                  const options = state.isAutoPartial && responseOptions?.partial !== false ? { partial: true as const } : responseOptions;
                  const globalOptions = { ...getCurrentLayouts(res, state, options), doctype: state.doctype };
                  const html = getHtml(component, { ...props, locals: res.locals }, globalOptions, options);
                  if (isForcedPartial(globalOptions, options)) warnIfPageExpected(req);
                  res.type("html").send(html);
            } catch (error) {
                  next(error);
            }
      };
}

/**
 * Sets up the function to render several views into one response
 */
function getRenderReactFragments(req: Request, res: Response, next: NextFunction, state: RenderState) {
      return (fragments: readonly ReactFragmentView[]) => {
            try {
                  const items = fragments.map(({ view, props, options = { partial: true } }) => {
                        // fragments are swapped into an existing page, so never have a doctype.
                        const globalOptions: ReactGlobalOptions = { ...getCurrentLayouts(res, state, options), doctype: false };
                        return {
                              html: getHtml(view, { ...props, locals: res.locals }, globalOptions, options),
                              isPartial: isForcedPartial(globalOptions, options),
                        };
                  });
                  if (items.every((item) => item.isPartial)) warnIfPageExpected(req);
                  res.type("html").send(items.map((item) => item.html).join(''));
            } catch (error) {
                  next(error);
            }
      };
}

/**
 * Gets the layouts set before this render. partial: false ignores anything that removed them.
 */
function getCurrentLayouts(res: Response, state: RenderState, responseOptions?: ReactResponseOptions): ReactGlobalOptions {
      const isFullPage = responseOptions?.partial === false;
      if (state.isAutoPartial && !isFullPage) return { defaultLayout: NoLayout, defaultChildLayout: NoLayout };
      const { layout, childLayout } = (isFullPage && state.removedLayouts) || res.reactLayouts;
      return { defaultLayout: layout, defaultChildLayout: childLayout };
}

/**
 * Gets the layouts giving precedence to the current response options.
 * partial:true strips both layouts unless that slot is set explicitly.
 */
function resolveLayouts(globalOptions?: ReactGlobalOptions, responseOptions?: ReactResponseOptions) {
      // the types do not allow partial with a layout, but JavaScript can still pass both.
      const { partial, layout, childLayout } = (responseOptions ?? {}) as Omit<ReactLayoutOptions, 'partial'> & { partial?: boolean };
      return {
            layout: layout || (partial ? NoLayout : globalOptions?.defaultLayout),
            childLayout: childLayout || (partial ? NoLayout : globalOptions?.defaultChildLayout),
      };
}

/**
 * The main layout was explicitly removed, rather than never being set.
 */
function isForcedPartial(globalOptions?: ReactGlobalOptions, responseOptions?: ReactResponseOptions) {
      return resolveLayouts(globalOptions, responseOptions).layout === NoLayout;
}

/**
 * Boosted and history restore requests replace the whole page, so a partial loses the layout.
 */
function warnIfPageExpected(req: Request) {
      const { isBoosted, isHistoryRestore } = req.htmx;
      if (!isBoosted && !isHistoryRestore) return;
      const type = isBoosted ? 'boosted' : 'history restore';
      console.warn(`tsx-express: ${req.method} ${req.originalUrl} is an HTMX ${type} request, which expects a full page, but it was rendered as a partial.`);
}

/**
 * Render function. Takes the component, properties and options to create an HTML output string.
 */
export function getHtml(
      view: ReactComponent<any>,
      props?: any,
      globalOptions?: ReactGlobalOptions,
      responseOptions?: ReactResponseOptions
): string {
      // if the value is noLayout we explicitly remove the layout.
      const layouts = resolveLayouts(globalOptions, responseOptions);
      const layout = layouts.layout === NoLayout ? undefined : layouts.layout;
      const layoutChild = layouts.childLayout === NoLayout ? undefined : layouts.childLayout;
      if (!isValidLayout(layout)) throw new Error("Invalid layout");
      if (!isValidLayout(layoutChild)) throw new Error("Invalid child layout");
      if (!isValidView(view)) throw new Error("Invalid view");
      try {
            // create the content element from the component and properties.
            let element = React.createElement(view, props)
            if (layoutChild) { element = React.createElement(layoutChild, props, element) }
            if (layout) { element = React.createElement(layout, props, element) }
            const html = renderToStaticMarkup(element);
            // JSX cannot include a doctype. Only a main layout is a full page.
            const doctype = layout ? globalOptions?.doctype ?? DEFAULT_DOCTYPE : false;
            return doctype ? doctype + html : html;
      } catch (error) {
            console.error('Error rendering : ', error);
            throw error;
      }
}

/**
 * Route handler for a view that only needs locals. Accepts the same options as renderReact.
 */
export function showView(view: ReactComponent<any>, options?: ReactResponseOptions) {
      const showView = function (req: Request, res: Response) {
            return res.renderReact(view, undefined, options);
      }
      return showView;
}

/**
 * Renders a view with a 404 status. Add this after all of the routes.
 */
export function showNotFound(view: ReactComponent<any>) {
      return function (req: Request, res: Response) {
            res.status(404).renderReact(view);
      }
}

/**
 * Renders a view when a route or view throws. Add this last, after the routes and showNotFound.
 */
export function reactErrorHandler(view: ReactComponent<IErrorViewProps>) {
      // Express identifies error handlers by their four arguments.
      return function (error: any, req: Request, res: Response, next: NextFunction) {
            // too late to change the response, or the error happened before tsxExpress ran.
            if (res.headersSent || !res.renderReact) return next(error);
            if (res.statusCode < 400) res.status(getErrorStatus(error));
            // if the error view throws, renderReact passes that error to the next handler.
            res.renderReact<any>(view, { error });
      }
}

/**
 * Uses the status set on the error, as Express does, for example 400 for an invalid request body.
 */
function getErrorStatus(error: any): number {
      const status = error?.status ?? error?.statusCode;
      return Number.isInteger(status) && status >= 400 && status < 600 ? status : 500;
}

function isValidLayout(view: any) {
      if (!view) return true;
      return isValidComponent(view);
}

function isValidView(view: any) {
      if (!view) return false;
      return isValidComponent(view);
}

function isValidComponent(view: any) {
      // Preact memo and forwardRef are functions, and their prototype looks like a class component.
      if (view?.prototype?.isReactComponent) {
            if (view.type) return isValidComponent(view.type);
            return typeof view.render === 'function';
      }
      if (typeof view === 'function') return true;
      if (view?.$$typeof === Symbol.for('react.memo')) return isValidComponent(view.type);
      if (view?.$$typeof === Symbol.for('react.forward_ref')) return typeof view.render === 'function';
      return false;
}
