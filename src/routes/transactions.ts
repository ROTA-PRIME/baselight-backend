import { Router } from 'express';
import { submitTx, getTxStatus } from '../controllers/txController';

export const transactionsRouter = Router();

transactionsRouter.post('/submit', submitTx);
transactionsRouter.get('/:hash', getTxStatus);
