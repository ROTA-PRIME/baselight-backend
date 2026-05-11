import { Router } from 'express';
import {
  listPools,
  getPool,
  fundPool,
  withdrawPool,
  refundPool,
} from '../controllers/poolsController';

export const poolsRouter = Router();

poolsRouter.get('/', listPools);
poolsRouter.get('/:project_id', getPool);
poolsRouter.post('/fund', fundPool);
poolsRouter.post('/withdraw', withdrawPool);
poolsRouter.post('/refund', refundPool);
