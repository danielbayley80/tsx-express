import express, { Express, Request, Response } from 'express';
import request from 'supertest';
import { HtmxResponse, NoLayout, ReactGlobalOptions, tsxExpress } from './../ReactViews';
import { HelloWorld, Layout1, LayoutChild, ViewError, ViewProps } from './mocks';

const PAGE = '<!DOCTYPE html><div class="custom"><div>Hello World</div></div>';
const FRAGMENT = '<div>Hello World</div>';

function createApp(options?: ReactGlobalOptions): Express {
      const app = express();
      app.use(tsxExpress(options));
      return app;
}

describe('Vary headers', () => {
      it('should vary on the HTMX headers when autoHtmxPartial is on', async () => {
            const app = createApp({ defaultLayout: Layout1, autoHtmxPartial: true });
            app.get('/', (req: Request, res: Response) => res.renderReact(HelloWorld));

            const expected = 'HX-Request, HX-Boosted, HX-History-Restore-Request';
            await request(app).get('/').expect('Vary', expected).expect(PAGE);
            await request(app).get('/').set('HX-Request', 'true').expect('Vary', expected).expect(FRAGMENT);
      });

      it('should not set Vary when autoHtmxPartial is off', async () => {
            const app = createApp({ defaultLayout: Layout1 });
            app.get('/', (req: Request, res: Response) => res.renderReact(HelloWorld));

            const response = await request(app).get('/').set('HX-Request', 'true');
            expect(response.headers.vary).toBeUndefined();
      });
});

describe('req.htmx', () => {
      // autoHtmxPartial is off, so this also checks the helpers are always attached.
      const app = createApp();
      app.get('/', (req: Request, res: Response) => { res.json(req.htmx); });

      const get = async (headers: Record<string, string>) => (await request(app).get('/').set(headers)).body;

      it('should describe a normal request', async () => {
            expect(await get({})).toEqual({ isHtmx: false, isPartial: false, isBoosted: false, isHistoryRestore: false });
      });

      it('should describe an HTMX request', async () => {
            expect(await get({ 'HX-Request': 'true' }))
                  .toEqual({ isHtmx: true, isPartial: true, isBoosted: false, isHistoryRestore: false });
      });

      it('should not treat a boosted request as a partial', async () => {
            expect(await get({ 'HX-Request': 'true', 'HX-Boosted': 'true' }))
                  .toEqual({ isHtmx: true, isPartial: false, isBoosted: true, isHistoryRestore: false });
      });

      it('should not treat a history restore request as a partial', async () => {
            expect(await get({ 'HX-Request': 'true', 'HX-History-Restore-Request': 'true' }))
                  .toEqual({ isHtmx: true, isPartial: false, isBoosted: false, isHistoryRestore: true });
      });

      it('should expose the remaining HTMX headers', async () => {
            expect(await get({
                  'HX-Request': 'true',
                  'HX-Target': 'results',
                  'HX-Trigger': 'next',
                  'HX-Trigger-Name': 'q',
                  'HX-Current-URL': 'http://localhost/search?q=a%20b',
                  'HX-Prompt': '100%',
            })).toMatchObject({
                  target: 'results',
                  trigger: 'next',
                  triggerName: 'q',
                  currentUrl: 'http://localhost/search?q=a%20b',
                  prompt: '100%',
            });
      });

      it('should decode values that HTMX has URI encoded', async () => {
            expect(await get({ 'HX-Prompt': encodeURIComponent('日本'), 'HX-Prompt-URI-AutoEncoded': 'true' }))
                  .toMatchObject({ prompt: '日本' });
            expect(await get({ 'HX-Prompt': '%E0%A4%A', 'HX-Prompt-URI-AutoEncoded': 'true' }))
                  .toMatchObject({ prompt: '%E0%A4%A' });
      });
});

describe('res.htmx', () => {
      const cases: [string, (htmx: HtmxResponse) => void, string, string][] = [
            ['redirect', (htmx) => htmx.redirect('/login'), 'HX-Redirect', '/login'],
            ['refresh', (htmx) => htmx.refresh(), 'HX-Refresh', 'true'],
            ['location', (htmx) => htmx.location('/search'), 'HX-Location', '/search'],
            ['location with options', (htmx) => htmx.location({ path: '/search', target: '#results' }), 'HX-Location', '{"path":"/search","target":"#results"}'],
            ['pushUrl', (htmx) => htmx.pushUrl('/search?q=a'), 'HX-Push-Url', '/search?q=a'],
            ['pushUrl disabled', (htmx) => htmx.pushUrl(false), 'HX-Push-Url', 'false'],
            ['pushUrl with non-ASCII text', (htmx) => htmx.pushUrl('/search?q=日本&x=%20'), 'HX-Push-Url', '/search?q=%E6%97%A5%E6%9C%AC&x=%20'],
            ['replaceUrl', (htmx) => htmx.replaceUrl('/search'), 'HX-Replace-Url', '/search'],
            ['replaceUrl disabled', (htmx) => htmx.replaceUrl(false), 'HX-Replace-Url', 'false'],
            ['retarget', (htmx) => htmx.retarget('#errors'), 'HX-Retarget', '#errors'],
            ['reswap', (htmx) => htmx.reswap('outerHTML'), 'HX-Reswap', 'outerHTML'],
            ['reselect', (htmx) => htmx.reselect('#results'), 'HX-Reselect', '#results'],
            ['trigger', (htmx) => htmx.trigger('saved'), 'HX-Trigger', 'saved'],
            ['trigger with details', (htmx) => htmx.trigger({ saved: { id: 1 } }), 'HX-Trigger', '{"saved":{"id":1}}'],
            ['triggerAfterSwap', (htmx) => htmx.triggerAfterSwap('saved'), 'HX-Trigger-After-Swap', 'saved'],
            ['triggerAfterSettle', (htmx) => htmx.triggerAfterSettle('saved'), 'HX-Trigger-After-Settle', 'saved'],
      ];

      it.each(cases)('should set the header for %s', async (_name, action, header, value) => {
            const app = createApp();
            app.get('/', (req: Request, res: Response) => {
                  action(res.htmx);
                  res.renderReact(HelloWorld);
            });
            await request(app).get('/').set('HX-Request', 'true').expect(200).expect(header, value).expect(FRAGMENT);
      });

      it.each([
            ['redirect', (htmx: HtmxResponse) => htmx.redirect('/login'), 'HX-Redirect'],
            ['refresh', (htmx: HtmxResponse) => htmx.refresh(), 'HX-Refresh'],
            ['location', (htmx: HtmxResponse) => htmx.location('/search'), 'HX-Location'],
      ])('should warn when %s is used without HTMX', async (method, action, header) => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => { });
            const app = createApp();
            app.get('/', (req: Request, res: Response) => {
                  action(res.htmx);
                  res.end();
            });
            const response = await request(app).get('/').expect(200);
            expect(response.headers[header.toLowerCase()]).toBeDefined();
            expect(warn).toHaveBeenCalledWith(`tsx-express: GET / used res.htmx.${method}(), but the request did not come from HTMX, so the browser ignores it.`);
            warn.mockRestore();
      });

      it('should not warn for a navigation header on an HTMX request', async () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => { });
            const app = createApp();
            app.get('/', (req: Request, res: Response) => {
                  res.htmx.redirect('/login');
                  res.end();
            });
            await request(app).get('/').set('HX-Request', 'true').expect(200);
            expect(warn).not.toHaveBeenCalled();
            warn.mockRestore();
      });

      it('should not warn when another HTMX header is set without HTMX', async () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => { });
            const app = createApp();
            app.get('/', (req: Request, res: Response) => {
                  res.htmx.trigger('saved');
                  res.end();
            });
            await request(app).get('/').expect(200);
            expect(warn).not.toHaveBeenCalled();
            warn.mockRestore();
      });

      it('should escape event details that a header cannot carry', async () => {
            const app = createApp();
            app.get('/', (req: Request, res: Response) => {
                  res.htmx.trigger({ saved: 'Café 日本 😀' });
                  res.end();
            });
            const response = await request(app).get('/').expect(200);
            expect(response.headers['hx-trigger']).toMatch(/^[\x20-\x7E]+$/);
            expect(JSON.parse(response.headers['hx-trigger'])).toEqual({ saved: 'Café 日本 😀' });
      });
});

describe('partial warning', () => {
      let warn: jest.SpyInstance;
      beforeEach(() => { warn = jest.spyOn(console, 'warn').mockImplementation(() => { }); });
      afterEach(() => warn.mockRestore());

      const boosted = { 'HX-Request': 'true', 'HX-Boosted': 'true' };
      const restored = { 'HX-Request': 'true', 'HX-History-Restore-Request': 'true' };

      const app = createApp({ defaultLayout: Layout1, autoHtmxPartial: true });
      app.get('/page', (req: Request, res: Response) => res.renderReact(HelloWorld));
      app.get('/option', (req: Request, res: Response) => res.renderReact(HelloWorld, {}, { partial: true }));
      app.get('/no-layout', (req: Request, res: Response) => res.renderReact(HelloWorld, {}, { layout: NoLayout }));
      app.get('/set-partial', (req: Request, res: Response) => {
            res.setReactPartial();
            res.renderReact(HelloWorld);
      });
      app.get('/fragments', (req: Request, res: Response) => {
            res.renderReactFragments([{ view: HelloWorld }, { view: HelloWorld }]);
      });

      it.each(['/option', '/no-layout', '/set-partial'])('should warn when %s forces a partial', async (path) => {
            await request(app).get(path).set(boosted).expect(200).expect(FRAGMENT);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn).toHaveBeenLastCalledWith(expect.stringContaining(`GET ${path} is an HTMX boosted request`));

            await request(app).get(path).set(restored).expect(200).expect(FRAGMENT);
            expect(warn).toHaveBeenCalledTimes(2);
            expect(warn).toHaveBeenLastCalledWith(expect.stringContaining('history restore request'));
      });

      it('should warn once for a response with several fragments', async () => {
            await request(app).get('/fragments').set(boosted).expect(FRAGMENT + FRAGMENT);
            expect(warn).toHaveBeenCalledTimes(1);
      });

      it('should not warn for direct visits or ordinary HTMX requests', async () => {
            for (const path of ['/option', '/no-layout', '/set-partial', '/fragments', '/page']) {
                  await request(app).get(path).expect(200);
                  await request(app).get(path).set('HX-Request', 'true').expect(200);
            }
            expect(warn).not.toHaveBeenCalled();
      });

      it('should not warn when the full page is rendered', async () => {
            await request(app).get('/page').set(boosted).expect(PAGE);
            await request(app).get('/page').set(restored).expect(PAGE);
            expect(warn).not.toHaveBeenCalled();
      });

      it('should not warn when the app has no layout to remove', async () => {
            const noLayoutApp = createApp();
            noLayoutApp.get('/', (req: Request, res: Response) => res.renderReact(HelloWorld));
            await request(noLayoutApp).get('/').set(boosted).expect(FRAGMENT);
            expect(warn).not.toHaveBeenCalled();
      });
});

describe('renderReactFragments', () => {
      const app = createApp({ defaultLayout: Layout1, defaultChildLayout: LayoutChild });

      app.get('/', (req: Request, res: Response) => {
            res.renderReactFragments([
                  { view: HelloWorld },
                  { view: ViewProps, props: { name: 'Daniel' } },
            ]);
      });
      app.get('/options', (req: Request, res: Response) => {
            res.renderReactFragments([
                  { view: HelloWorld },
                  { view: ViewProps, props: { name: 'Daniel' }, options: { layout: NoLayout, childLayout: LayoutChild } },
                  { view: HelloWorld, options: { layout: Layout1, childLayout: NoLayout } },
            ]);
      });
      app.get('/error', (req: Request, res: Response) => {
            res.renderReactFragments([{ view: HelloWorld }, { view: ViewError, props: { name: '' } }]);
      });

      it('should join the views without layouts', async () => {
            await request(app).get('/')
                  .expect(200)
                  .expect('Content-Type', /text\/html/)
                  .expect('<div>Hello World</div><div>Hello Daniel</div>');
      });

      it('should apply options to individual views, without a doctype', async () => {
            await request(app).get('/options').expect(
                  '<div>Hello World</div>'
                  + '<section class="child"><div>Hello Daniel</div></section>'
                  + '<div class="custom"><div>Hello World</div></div>'
            );
      });

      it('should send nothing but the error when one view throws', async () => {
            const response = await request(app).get('/error').expect(500);
            expect(response.text).not.toContain('Hello World');
      });
});
