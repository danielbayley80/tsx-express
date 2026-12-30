
 

import express, { Express, Request, Response } from 'express';
import {  tsxExpress, NoLayout } from './../ReactViews';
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
              .expect('<div class="custom"><div>Hello World</div></div>');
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
              .expect('<body><div>Hello World</div></body>');

          await request(app)
              .get('/default')
              .expect(200)
              .expect('<div class="custom"><div>Hello World</div></div>');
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
              .expect('<div class="custom"><div>Hello World</div></div>');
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
              .expect('<div class="custom"><div>Hello World</div></div>');
      });

      it('should keep the layout for a boosted HTMX request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .set('hx-boosted', 'true')
              .expect(200)
              .expect('<div class="custom"><div>Hello World</div></div>');
      });

      it('should keep the layout for a history restore request', async () => {
          await request(app)
              .get('/')
              .set('hx-request', 'true')
              .set('hx-history-restore-request', 'true')
              .expect(200)
              .expect('<div class="custom"><div>Hello World</div></div>');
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
              .expect('<div class="custom"><div>Hello World</div></div>');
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
              .expect('<div class="custom"><div>Hello World</div></div>');
      });
  });

  describe('autoHtmxPartial later overrides', () => {
      let app: Express;

      beforeEach(() => {
          app = express();
          app.use(tsxExpress({defaultLayout:Layout1, autoHtmxPartial:true}));

          app.get('*', (req: Request, res: Response, next) => {
               if (req.path === '/restored') {
                    res.setReactLayouts(undefined, LayoutGlobal);
               }
               next();
          });

          app.get('/restored', (req: Request, res: Response) => {
               res.renderReact(HelloWorld, {} );
          });

          app.get('/route-restore', (req: Request, res: Response) => {
               res.setReactLayouts(undefined, Layout1);
               res.renderReact(HelloWorld, {} );
          });

          app.get('/explicit-layout', (req: Request, res: Response) => {
               res.renderReact(HelloWorld, {}, { layout: LayoutGlobal });
          });
      });

      it('should allow a later star handler to restore a layout', async () => {
          await request(app)
              .get('/restored')
              .set('hx-request', 'true')
              .expect(200)
              .expect('<body><div>Hello World</div></body>');
      });

      it('should allow a route to restore a layout', async () => {
          await request(app)
              .get('/route-restore')
              .set('hx-request', 'true')
              .expect(200)
              .expect('<div class="custom"><div>Hello World</div></div>');
      });

      it('should allow explicit renderReact layout options to override', async () => {
          await request(app)
              .get('/explicit-layout')
              .set('hx-request', 'true')
              .expect(200)
              .expect('<body><div>Hello World</div></body>');
      });
  });