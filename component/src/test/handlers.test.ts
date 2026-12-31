import express, { Express, NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { NoLayout, ReactGlobalOptions, reactErrorHandler, showNotFound, showView, tsxExpress } from './../ReactViews';
import { HelloWorld, Layout1, LayoutChild, LayoutGlobal, ViewError, ViewErrorPage, ViewNotFound, ViewProps } from './mocks';

function createApp(options?: ReactGlobalOptions): Express {
      const app = express();
      app.use(tsxExpress(options));
      app.use((req: Request, res: Response, next: NextFunction) => {
            res.locals.message = 'local';
            next();
      });
      return app;
}

describe('doctype', () => {
      it('should use the doctype from the startup options', async () => {
            const app = createApp({ defaultLayout: Layout1, doctype: false });
            app.get('/', showView(HelloWorld));
            await request(app).get('/').expect('<div class="custom"><div>Hello World</div></div>');
      });
});

describe('showView', () => {
      const app = createApp({ defaultLayout: Layout1, defaultChildLayout: LayoutChild });
      app.get('/default', showView(HelloWorld));
      app.get('/partial', showView(HelloWorld, { partial: true }));
      app.get('/layout', showView(HelloWorld, { layout: LayoutGlobal }));
      app.get('/child', showView(HelloWorld, { childLayout: NoLayout }));

      it.each([
            ['/default', '<!DOCTYPE html><div class="custom"><section class="child"><div>Hello World</div></section></div>'],
            ['/partial', '<div>Hello World</div>'],
            ['/layout', '<!DOCTYPE html><body><section class="child"><div>Hello World</div></section></body>'],
            ['/child', '<!DOCTYPE html><div class="custom"><div>Hello World</div></div>'],
      ])('should render %s', async (path, html) => {
            await request(app).get(path).expect(200).expect(html);
      });
});

describe('status codes', () => {
      it('should keep a status set by the route', async () => {
            const app = createApp();
            app.get('/', (req: Request, res: Response) => { res.status(422).renderReact(ViewProps, { name: 'Daniel' }); });
            await request(app).get('/').expect(422).expect('<div>Hello Daniel</div>');
      });
});

describe('showNotFound', () => {
      const app = createApp({ defaultLayout: Layout1, autoHtmxPartial: true });
      app.get('/', showView(HelloWorld));
      app.use(showNotFound(ViewNotFound));

      it('should render the view with a 404 status', async () => {
            await request(app).get('/missing').expect(404)
                  .expect('<!DOCTYPE html><div class="custom"><h1>Not found local</h1></div>');
      });

      it('should follow the partial rules for HTMX', async () => {
            await request(app).get('/missing').set('HX-Request', 'true').expect(404).expect('<h1>Not found local</h1>');
      });

      it('should not affect other routes', async () => {
            await request(app).get('/').expect(200);
      });
});

describe('reactErrorHandler', () => {
      // getHtml logs errors thrown by views
      let log: jest.SpyInstance;
      beforeEach(() => { log = jest.spyOn(console, 'error').mockImplementation(() => { }); });
      afterEach(() => log.mockRestore());

      const page = (message: string) => `<!DOCTYPE html><div class="custom"><h1>${message} local</h1></div>`;

      it('should render errors from routes and views with a 500 status', async () => {
            const app = createApp({ defaultLayout: Layout1 });
            app.get('/route', () => { throw new Error('Route failed'); });
            app.get('/view', showView(ViewError));
            app.use(reactErrorHandler(ViewErrorPage));

            await request(app).get('/route').expect(500).expect(page('Route failed'));
            await request(app).get('/view').expect(500).expect(page('Error rendering test view'));
      });

      it('should keep an error status from the route or the error', async () => {
            const app = createApp({ defaultLayout: Layout1 });
            app.get('/route', (req: Request, res: Response) => {
                  res.status(503);
                  throw new Error('Down');
            });
            app.get('/error', () => { throw Object.assign(new Error('Bad'), { status: 400 }); });
            app.get('/invalid', () => { throw Object.assign(new Error('Odd'), { status: 200 }); });
            app.use(reactErrorHandler(ViewErrorPage));

            await request(app).get('/route').expect(503).expect(page('Down'));
            await request(app).get('/error').expect(400).expect(page('Bad'));
            await request(app).get('/invalid').expect(500).expect(page('Odd'));
      });

      it('should pass on an error thrown by the error view', async () => {
            const app = createApp();
            app.get('/', () => { throw new Error('Route failed'); });
            app.use(reactErrorHandler(ViewError as any));
            app.use((error: any, req: Request, res: Response, next: NextFunction) => { res.send(`next: ${error.message}`); });

            await request(app).get('/').expect(500).expect('next: Error rendering test view');
      });

      it('should pass on the error when tsxExpress has not run', async () => {
            const app = express();
            app.use(() => { throw new Error('Too early'); });
            app.use(tsxExpress());
            app.use(reactErrorHandler(ViewErrorPage));
            app.use((error: any, req: Request, res: Response, next: NextFunction) => { res.status(500).send(`next: ${error.message}`); });

            await request(app).get('/').expect(500).expect('next: Too early');
      });

      it('should pass on the error when the response has started', async () => {
            const app = createApp();
            const forwarded = jest.fn();
            app.get('/', (req: Request, res: Response) => {
                  res.write('started');
                  throw new Error('Too late');
            });
            app.use(reactErrorHandler(ViewErrorPage));
            app.use((error: any, req: Request, res: Response, next: NextFunction) => {
                  forwarded(error.message);
                  res.end();
            });

            await request(app).get('/').expect(200).expect('started');
            expect(forwarded).toHaveBeenCalledWith('Too late');
      });
});
