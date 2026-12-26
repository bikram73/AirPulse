import express, { Request, Response } from 'express';
import serverless from 'serverless-http';
import {
  applyBaseMiddleware,
  applyJsonErrorGuard,
  createApiRouter,
} from '../../server/app';

const app = express();
applyBaseMiddleware(app);

const apiRouter = createApiRouter();

// Mount on all possible Netlify forwarding prefixes so /api/* always matches
app.use('/.netlify/functions/api', apiRouter);
app.use('/api', apiRouter);
app.use('/', apiRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

applyJsonErrorGuard(app);

export const handler = serverless(app);
