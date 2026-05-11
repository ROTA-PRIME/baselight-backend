import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as sorobanService from '../services/sorobanService';

const SubmitSchema = z.object({
  signedXdr: z.string().min(1),
});

export async function submitTx(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { signedXdr } = SubmitSchema.parse(req.body);
    const hash = await sorobanService.submitSignedXdr(signedXdr);
    res.json({ hash });
  } catch (err) {
    next(err);
  }
}

export async function getTxStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = await sorobanService.getTransactionStatus(req.params.hash);
    if (!status) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json(status);
  } catch (err) {
    next(err);
  }
}
