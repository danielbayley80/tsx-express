
 

import express, { Express, Request, Response } from 'express';
import {  tsxExpress, NoLayout } from './../ReactViews';
import request from 'supertest';
import {HelloWorld, Layout1, LayoutGlobal, ViewLocals} from './mocks'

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