
 

import express, { Express, Request, Response } from 'express';
import {  tsxExpress, NoLayout, showView } from './../ReactViews';
import request from 'supertest';
import {HelloWorld, Layout1, LayoutChild, LayoutGlobal, ViewLocals} from './mocks'

describe('tsxExpress', () => {
    let app: Express;

    beforeEach(() => {
        app = express();
        app.use(tsxExpress());
        
        app.get('/', (req: Request, res: Response) => {
            res.renderReact(HelloWorld,null)

        });
    });

    it('should attach renderReact to the response object', async () => {
        await request(app)
            .get('/')
            .expect(200)
            .expect('<div>Hello World</div>');
    });
});



describe('renderReact', () => {
    let app: Express;

    beforeEach(() => {
        app = express();
        app.use(tsxExpress());
    });

    it('should render a React component and send the HTML as response', async () => {
 
        app.get('/', (req: Request, res: Response) => {
            res.locals.message = 'Hello from locals';
            res.renderReact(ViewLocals);
        });

        await request(app)
            .get('/')
            .expect(200)
            .expect('<div>Hello from locals</div>');
    });

    it('should handle errors during rendering', async () => {
        const ErrorComponent: React.FC<any> = () => {
            throw new Error('Test Error');
        };

        app.get('/', (req: Request, res: Response) => {
            res.renderReact(ErrorComponent, {});
        });

        await request(app)
            .get('/')
            .expect(500);
    });
});


describe('renderReact with custom layout', () => {
      let app: Express;
  
      beforeEach(() => {
          app = express();
          app.use(tsxExpress());
      });
  
      it('should render with a custom layout', async () => {

          app.get('/', (req: Request, res: Response) => {
              res.renderReact(HelloWorld, {}, { layout: Layout1 });
          });
  
          await request(app)
              .get('/')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });
  });


  describe('setReactLayouts removing layout', () => {
      let app: Express;
  
      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1}));
      });
  
      it('should render without layout', async () => {

          app.get('/', (req: Request, res: Response) => {
               res.setReactLayouts(NoLayout, NoLayout)
               res.renderReact(HelloWorld, {} );
          });
  
          await request(app)
              .get('/')
              .expect(200)
              .expect('<div>Hello World</div>');
      });
  });

  describe('setReactLayouts request isolation', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1}));

          app.get('/override', (req: Request, res: Response) => {
               res.setReactLayouts(undefined, LayoutGlobal)
               res.renderReact(HelloWorld, {} );
          });

          app.get('/default', (req: Request, res: Response) => {
               res.renderReact(HelloWorld, {} );
          });
      });

      it('should not share layout overrides across requests', async () => {
          await request(app)
              .get('/override')
              .expect(200)
              .expect('<!DOCTYPE html><body><div>Hello World</div></body>');

          await request(app)
              .get('/default')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });
  });

  describe('setReactLayouts with no startup options', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress());

          app.get('/', (req: Request, res: Response) => {
               res.setReactLayouts(undefined, Layout1)
               res.renderReact(HelloWorld, {} );
          });
      });

      it('should apply layouts set on the response', async () => {
          await request(app)
              .get('/')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });
  });

  describe('setReactPartial', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1, defaultChildLayout:LayoutChild}));

          app.get('/', (req: Request, res: Response) => {
               res.setReactPartial();
               res.renderReact(HelloWorld, {} );
          });
      });

      it('should strip layout and child layout', async () => {
          await request(app)
              .get('/')
              .expect(200)
              .expect('<div>Hello World</div>');
      });
  });

  describe('renderReact partial option', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1, defaultChildLayout:LayoutChild}));

          app.get('/', (req: Request, res: Response) => {
               res.renderReact(HelloWorld, {}, { partial: true });
          });
      });

      it('should strip layouts for that render', async () => {
          await request(app)
              .get('/')
              .expect(200)
              .expect('<div>Hello World</div>');
      });
  });

  describe('autoHtmxPartial', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1, autoHtmxPartial:true}));

          app.get('/', (req: Request, res: Response) => {
               res.renderReact(HelloWorld, {} );
          });
      });

      it('should strip layouts for an HTMX request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .expect(200)
              .expect('<div>Hello World</div>');
      });

      it('should keep the default layout for a normal request', async () => {
          await request(app)
              .get('/')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });

      it('should keep the layout for a boosted HTMX request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .set('hx-boosted', 'true')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });

      it('should keep the layout for a history restore request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .set('hx-history-restore-request', 'true')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });

      it('should not leak a partial response into the next request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .expect(200)
              .expect('<div>Hello World</div>');

          await request(app)
              .get('/')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });
  });

  describe('autoHtmxPartial disabled', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1}));

          app.get('/', (req: Request, res: Response) => {
               res.renderReact(HelloWorld, {} );
          });
      });

      it('should keep layouts for an HTMX request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .expect(200)
              .expect('<!DOCTYPE html><div class="custom"><div>Hello World</div></div>');
      });
  });

  describe('autoHtmxPartial with layouts set later', () => {
      const VIEW = '<div>Hello World</div>';
      const DEFAULT = `<!DOCTYPE html><div class="custom">${VIEW}</div>`;
      const GLOBAL = `<!DOCTYPE html><body>${VIEW}</body>`;
      const GLOBAL_CHILD = `<!DOCTYPE html><body><section class="child">${VIEW}</section></body>`;
      const CHILD = `<section class="child">${VIEW}</section>`;

      const app = express();
      app.use(tsxExpress({defaultLayout:Layout1, autoHtmxPartial:true}));
      app.use('/account', (req: Request, res: Response, next) => {
           res.setReactLayouts(LayoutChild, LayoutGlobal);
           next();
      });
      app.use('/fragment', (req: Request, res: Response, next) => {
           res.setReactPartial();
           next();
      });
      app.get('/account', showView(HelloWorld));
      app.get('/account/full', showView(HelloWorld, { partial: false }));
      app.get('/layout', showView(HelloWorld, { layout: LayoutGlobal }));
      app.get('/child', showView(HelloWorld, { childLayout: LayoutChild }));
      app.get('/full', showView(HelloWorld, { partial: false }));
      app.get('/full-layout', showView(HelloWorld, { partial: false, layout: LayoutGlobal }));
      app.get('/full-child', showView(HelloWorld, { partial: false, layout: NoLayout, childLayout: LayoutChild }));
      app.get('/fragment', showView(HelloWorld));
      app.get('/fragment/full', showView(HelloWorld, { partial: false }));
      app.get('/fragment/layout', showView(HelloWorld, { layout: LayoutGlobal }));
      app.get('/fragment/set', (req: Request, res: Response) => {
           res.setReactLayouts(undefined, LayoutGlobal);
           res.renderReact(HelloWorld);
      });
      app.get('/fragment/set-full', (req: Request, res: Response) => {
           res.setReactLayouts(LayoutChild, LayoutGlobal);
           res.setReactPartial();
           res.renderReact(HelloWorld, undefined, { partial: false });
      });

      // history restore requests for a partial also log a warning, see htmx.test.ts
      let warn: jest.SpyInstance;
      beforeEach(() => { warn = jest.spyOn(console, 'warn').mockImplementation(() => { }); });
      afterEach(() => warn.mockRestore());

      // path, normal request, HTMX partial request
      it.each([
           ['/account', GLOBAL_CHILD, VIEW],
           ['/account/full', GLOBAL_CHILD, GLOBAL_CHILD],
           ['/layout', GLOBAL, VIEW],
           ['/child', `<!DOCTYPE html><div class="custom">${CHILD}</div>`, VIEW],
           ['/full', DEFAULT, DEFAULT],
           ['/full-layout', GLOBAL, GLOBAL],
           ['/full-child', CHILD, CHILD],
           ['/fragment', VIEW, VIEW],
           ['/fragment/full', DEFAULT, DEFAULT],
           ['/fragment/layout', GLOBAL, VIEW],
           ['/fragment/set', GLOBAL, VIEW],
           ['/fragment/set-full', GLOBAL_CHILD, GLOBAL_CHILD],
      ])('should render %s for a page and for HTMX', async (path, page, htmx) => {
          await request(app).get(path).expect(200).expect(page);
          await request(app).get(path).set('hx-request', 'true').expect(200).expect(htmx);
          await request(app).get(path).set({ 'hx-request': 'true', 'hx-history-restore-request': 'true' }).expect(200).expect(page);
      });
  });

  describe('autoHtmxPartial with fragments', () => {
      it('should only add layouts that are set on the fragment', async () => {
          const app = express();
          app.use(tsxExpress({defaultLayout:Layout1, autoHtmxPartial:true}));
          app.get('/', (req: Request, res: Response) => {
               res.setReactLayouts(undefined, LayoutGlobal);
               res.renderReactFragments([
                    { view: HelloWorld },
                    { view: HelloWorld, options: { childLayout: LayoutChild } },
                    { view: HelloWorld, options: { partial: false } },
               ]);
          });
          await request(app).get('/').set('hx-request', 'true').expect(200).expect(
               '<div>Hello World</div>'
               + '<section class="child"><div>Hello World</div></section>'
               + '<body><div>Hello World</div></body>'
          );
      });
  });
