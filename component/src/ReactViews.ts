import { Express, NextFunction, Request, Response } from 'express';
import React from 'react';
import ReactDOMServer from 'react-dom/server';

export type ReactComponent<P = any> = React.FC<P> | React.ExoticComponent<P>;

export type ReactLayout<P = any> = ReactComponent<P> | NoLayout;

declare global {
      namespace Express {
          interface Response {
              renderReact: <P>(component: ReactComponent<P>, props?: P, options?: ReactResponseOptions) => void;
              setReactLayouts: <P>(childLayout?: ReactLayout ,layout?: ReactLayout) => void;
              setReactPartial: () => void;
              reactLayouts: {
                  layout?: ReactLayout;
                  childLayout?: ReactLayout;
                };
          }
      }
  }

  export interface ILayoutProps {
      children : React.ReactNode;
      locals: Express.Locals;
  }

  export interface IViewProps {
      locals: Express.Locals;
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
      autoHtmxPartial?: boolean;         // strip layouts for HTMX partial requests.
}

/**
 * Options applied per requesting on rendering.
 */
export interface ReactResponseOptions {
      layout?: ReactComponent<any> | NoLayout;      // overrides the layout for this request with either a layout or removing the default.
      childLayout?: ReactComponent<any> | NoLayout;
      partial?: boolean;                            // strip both layouts for this render.
}

/**
 * Register the renderReact function
 */

export function tsxExpress(options?: ReactGlobalOptions) {

      const defaults = { ...options };

      return (req: Request, res: Response, next: NextFunction) => {
        // Add methods to the response object

        res.reactLayouts = {
            layout: defaults.defaultLayout,
            childLayout: defaults.defaultChildLayout,
          };
          res.setReactLayouts = (childLayout, layout) => {
            if (childLayout) res.reactLayouts.childLayout = childLayout;
            if (layout) res.reactLayouts.layout = layout;
          };
          res.setReactPartial = () => {
            res.reactLayouts.layout = NoLayout;
            res.reactLayouts.childLayout = NoLayout;
          };

        if (defaults.autoHtmxPartial && isHtmxPartial(req)) {
          res.setReactPartial();
        }

        res.renderReact = getRenderReact(res, next);
        next(); // Proceed to the next middleware
      };
    }

/**
 * Sets up the render function
 */
function getRenderReact(res: Response, next: NextFunction) {
      return (
        component: ReactComponent<any>,
        props: any,
        responseOptions?: ReactResponseOptions
      ) => {
        try {
          const viewProps = { ...props, locals: res.locals };
          const html = getHtml(
            component,
            viewProps,
            {
              defaultLayout: res.reactLayouts.layout,
              defaultChildLayout: res.reactLayouts.childLayout,
            },
            responseOptions
          );
          res.type("html").send(html);
        } catch (error) {
          next(error);
        }
      };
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
      // get the layout giving precedence to the current response options.
      // if the value is noLayout we explicitly remove the layout.
      // partial:true strips both layouts unless that slot is set explicitly.
      let layout = responseOptions?.layout || (responseOptions?.partial ? NoLayout : globalOptions?.defaultLayout)
      if (layout === NoLayout) layout = undefined;
      let layoutChild = responseOptions?.childLayout || (responseOptions?.partial ? NoLayout : globalOptions?.defaultChildLayout)
      if (layoutChild === NoLayout) layoutChild = undefined;
      if (!isValidLayout(layout)) throw new Error("Invalid layout");
      if (!isValidLayout(layoutChild)) throw new Error("Invalid child layout");
      if (!isValidView(view)) throw new Error("Invalid view");
      try {
            // create the content element from the component and properties.
            let element = React.createElement(view, props)
            if (layoutChild) {  element = React.createElement(layoutChild, props, element) }
            if (layout) {  element = React.createElement(layout, props, element) }
            return ReactDOMServer.renderToStaticMarkup(element);
      } catch (error) {
            console.error('Error rendering : ', error);
            throw error;
      }
}

export function showView(view:ReactComponent<any>) {
      const  showView = function (req: Request, res: Response) {
             return res.renderReact(view);
      }
      return showView;
}

function isHtmxPartial(req: Request) {
      return Boolean(
            req.headers["hx-request"] &&
            !req.headers["hx-boosted"] &&
            !req.headers["hx-history-restore-request"]
      );
  }

function isValidLayout(view:any) {
      if (!view) return true;
      return isValidComponent(view);
  }

function isValidView(view:any) {
      if (!view) return false;
      return isValidComponent(view);
  }

function isValidComponent(view:any) {
      if (view?.prototype?.isReactComponent) return false;
      if ( typeof view === 'function' ) return true;
      if (view?.$$typeof === Symbol.for('react.memo')) return isValidComponent(view.type);
      if (view?.$$typeof === Symbol.for('react.forward_ref')) return typeof view.render === 'function';
      return false;
  }
  