/**
 * Optional HTMX attribute types for TSX views. Types only, there is no runtime code.
 *
 *    import "tsx-express/htmx-jsx";
 *
 * Do not import this alongside typed-htmx, as both add the same attributes.
 *
 * String values are preferred, for example hx-boost="true". Preact also renders a boolean
 * true as a bare attribute, which HTMX treats as enabled.
 */
import type { } from 'preact';
import type { HtmxSwap, HtmxSwapStyle } from './htmx';

// Allows any string while keeping the known values in autocomplete.
type AnyString = string & {};

type HtmxBoolean = 'true' | 'false' | boolean;
type HtmxUrlOrBoolean = HtmxBoolean | AnyString;

type HtmxSelector =
      | 'this'
      | 'body'
      | 'next'
      | 'previous'
      | `closest ${string}`
      | `find ${string}`
      | `next ${string}`
      | `previous ${string}`
      | AnyString;

type HtmxTriggerSpec =
      | 'click'
      | 'change'
      | 'submit'
      | 'input'
      | 'keyup'
      | 'load'
      | 'revealed'
      | 'intersect'
      | 'click once'
      | 'input changed delay:500ms'
      | 'keyup changed delay:500ms'
      | `every ${string}`
      | AnyString;

type HtmxSync =
      | 'this:drop'
      | 'this:abort'
      | 'this:replace'
      | 'this:queue first'
      | 'this:queue last'
      | 'this:queue all'
      | AnyString;

export interface HtmxAttributes {
      // requests
      'hx-get'?: string;
      'hx-post'?: string;
      'hx-put'?: string;
      'hx-patch'?: string;
      'hx-delete'?: string;
      'hx-trigger'?: HtmxTriggerSpec;
      'hx-boost'?: HtmxBoolean;
      'hx-sync'?: HtmxSync;
      'hx-request'?: string;
      'hx-confirm'?: string;
      'hx-prompt'?: string;
      'hx-validate'?: HtmxBoolean;

      // request data
      'hx-vals'?: string;
      /** @deprecated use hx-vals */
      'hx-vars'?: string;
      'hx-headers'?: string;
      'hx-include'?: HtmxSelector;
      'hx-params'?: '*' | 'none' | `not ${string}` | AnyString;
      'hx-encoding'?: 'multipart/form-data' | AnyString;

      // swapping
      'hx-target'?: HtmxSelector;
      'hx-swap'?: HtmxSwap;
      'hx-swap-oob'?: 'true' | HtmxSwapStyle | `${HtmxSwapStyle}:${string}` | AnyString;
      'hx-select'?: string;
      'hx-select-oob'?: string;
      'hx-preserve'?: 'true' | '' | boolean;

      // history
      'hx-push-url'?: HtmxUrlOrBoolean;
      'hx-replace-url'?: HtmxUrlOrBoolean;
      'hx-history'?: 'false' | 'true';
      'hx-history-elt'?: 'true' | '' | boolean;

      // behaviour
      'hx-indicator'?: HtmxSelector;
      'hx-disabled-elt'?: HtmxSelector;
      'hx-disable'?: 'true' | '' | boolean;
      'hx-disinherit'?: '*' | AnyString;
      'hx-inherit'?: '*' | AnyString;
      'hx-ext'?: string;

      // Events. TSX allows one colon in an attribute name, so hx-on:click is valid but
      // hx-on:htmx:after-swap is a syntax error. HTMX events use the hx-on-- form instead.
      'hx-on:click'?: string;
      'hx-on:change'?: string;
      'hx-on:input'?: string;
      'hx-on:submit'?: string;
      'hx-on:keydown'?: string;
      'hx-on:keyup'?: string;
      'hx-on:focus'?: string;
      'hx-on:blur'?: string;
      'hx-on--config-request'?: string;
      'hx-on--before-request'?: string;
      'hx-on--after-request'?: string;
      'hx-on--before-swap'?: string;
      'hx-on--after-swap'?: string;
      'hx-on--after-settle'?: string;
      'hx-on--load'?: string;
      'hx-on--response-error'?: string;
      'hx-on--send-error'?: string;
      // Other events are valid in TSX without being listed. These check them in an object.
      [handler: `hx-on:${string}`]: string | undefined;
      [handler: `hx-on-${string}`]: string | undefined;
}

declare module 'preact' {
      interface HTMLAttributes<RefType extends EventTarget = EventTarget> extends HtmxAttributes { }
}
