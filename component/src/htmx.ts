import { Request, Response } from 'express';

/**
 * Swap styles known to HTMX. Any other string is allowed, so modifiers such as
 * "innerHTML swap:200ms" and custom swap styles are still valid.
 */
export type HtmxSwapStyle =
      | 'innerHTML'
      | 'outerHTML'
      | 'textContent'
      | 'beforebegin'
      | 'afterbegin'
      | 'beforeend'
      | 'afterend'
      | 'delete'
      | 'none';
export type HtmxSwap = HtmxSwapStyle | (string & {});

/**
 * HTMX request data, available as req.htmx.
 * These are plain request headers, so do not use them for access control.
 */
export interface HtmxRequest {
      isHtmx: boolean;                 // the request came from HTMX.
      isPartial: boolean;              // HTMX wants a fragment: not boosted and not a history restore.
      isBoosted: boolean;              // the request came from an hx-boost link or form.
      isHistoryRestore: boolean;       // HTMX is restoring a page missing from its history cache.
      target?: string;                 // id of the target element.
      trigger?: string;                // id of the element that triggered the request.
      triggerName?: string;            // name of the element that triggered the request.
      currentUrl?: string;             // URL the browser was on when the request was made.
      prompt?: string;                 // text entered in an hx-prompt dialog.
}

/**
 * Options for a client side navigation using HX-Location.
 */
export interface HtmxLocation {
      path: string;
      source?: string;
      event?: string;
      handler?: string;
      target?: string;
      swap?: HtmxSwap;
      values?: Record<string, unknown>;
      headers?: Record<string, string>;
      select?: string;
}

/**
 * An event name, or an object of event names and their details.
 */
export type HtmxTrigger = string | Record<string, unknown>;

/**
 * HTMX response headers, available as res.htmx.
 * These only set headers. The route still needs to render or end the response.
 */
export interface HtmxResponse {
      redirect: (url: string) => void;                    // full page redirect in the browser.
      refresh: () => void;                                // full page refresh in the browser.
      location: (location: string | HtmxLocation) => void; // navigate without a full page reload.
      pushUrl: (url: string | false) => void;             // add a URL to the browser history, or prevent it.
      replaceUrl: (url: string | false) => void;          // replace the current URL, or prevent it.
      retarget: (selector: string) => void;               // swap into a different element.
      reswap: (swap: HtmxSwap) => void;                   // use a different swap style.
      reselect: (selector: string) => void;               // choose which part of the response is swapped.
      trigger: (event: HtmxTrigger) => void;              // trigger events as soon as the response is received.
      triggerAfterSwap: (event: HtmxTrigger) => void;
      triggerAfterSettle: (event: HtmxTrigger) => void;
}

/**
 * Reads the HTMX request headers
 */
export function getHtmxRequest(req: Request): HtmxRequest {
      const isHtmx = Boolean(req.get('HX-Request'));
      const isBoosted = Boolean(req.get('HX-Boosted'));
      const isHistoryRestore = Boolean(req.get('HX-History-Restore-Request'));

      return {
            isHtmx,
            isPartial: isHtmx && !isBoosted && !isHistoryRestore,
            isBoosted,
            isHistoryRestore,
            target: getHeader(req, 'HX-Target'),
            trigger: getHeader(req, 'HX-Trigger'),
            triggerName: getHeader(req, 'HX-Trigger-Name'),
            currentUrl: getHeader(req, 'HX-Current-URL'),
            prompt: getHeader(req, 'HX-Prompt'),
      };
}

/**
 * Creates the helpers that set HTMX response headers
 */
export function getHtmxResponse(req: Request, res: Response): HtmxResponse {
      const set = (name: string, value: string) => { res.setHeader(name, value); };

      // A normal browser ignores these headers, so the user would stay on the current page.
      const navigate = (method: string, name: string, value: string) => {
            if (!req.get('HX-Request')) {
                  console.warn(`tsx-express: ${req.method} ${req.originalUrl} used res.htmx.${method}(), but the request did not come from HTMX, so the browser ignores it.`);
            }
            set(name, value);
      };

      return {
            redirect: (url) => navigate('redirect', 'HX-Redirect', encodeText(url)),
            refresh: () => navigate('refresh', 'HX-Refresh', 'true'),
            location: (location) => navigate('location', 'HX-Location', typeof location === 'string' ? encodeText(location) : encodeJson(location)),
            pushUrl: (url) => set('HX-Push-Url', url === false ? 'false' : encodeText(url)),
            replaceUrl: (url) => set('HX-Replace-Url', url === false ? 'false' : encodeText(url)),
            retarget: (selector) => set('HX-Retarget', selector),
            reswap: (swap) => set('HX-Reswap', swap),
            reselect: (selector) => set('HX-Reselect', selector),
            trigger: (event) => set('HX-Trigger', encodeTrigger(event)),
            triggerAfterSwap: (event) => set('HX-Trigger-After-Swap', encodeTrigger(event)),
            triggerAfterSettle: (event) => set('HX-Trigger-After-Settle', encodeTrigger(event)),
      };
}

/**
 * HTMX URI encodes a value the browser cannot send as a header, and flags it with a second header.
 */
function getHeader(req: Request, name: string): string | undefined {
      const value = req.get(name);
      if (!value || req.get(`${name}-URI-AutoEncoded`) !== 'true') return value;
      try {
            return decodeURIComponent(value);
      } catch {
            return value;
      }
}

function encodeTrigger(event: HtmxTrigger): string {
      return typeof event === 'string' ? event : encodeJson(event);
}

// Headers cannot carry most non-ASCII characters, so URLs are percent encoded and JSON is escaped.
function encodeText(url: string): string {
      return url.replace(/[^\x00-\x7F]+/g, encodeURIComponent);
}

function encodeJson(value: object): string {
      return JSON.stringify(value).replace(/[^\x00-\x7E]/g, (char) => (
            '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0')
      ));
}
