import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { logger } from './config/logger';
import { projectsRouter } from './routes/projects';
import { poolsRouter } from './routes/pools';
import { transactionsRouter } from './routes/transactions';
import { errorHandler } from './middleware/errorHandler';
import { indexerService } from './services/indexerService';

const app = express();
const PORT = process.env.PORT ?? 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

// Routes
app.use('/api/projects', projectsRouter);
app.use('/api/pools', poolsRouter);
app.use('/api/tx', transactionsRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', network: process.env.STELLAR_NETWORK });
});

// Error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info({ port: PORT, network: process.env.STELLAR_NETWORK }, 'baselight-backend started');
  indexerService.start();
});

export default app;
