import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../config/logger';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof Error) {
    logger.error({ err }, err.message);
    res.status(500).json({ error: err.message });
    return;
  }

  logger.error({ err }, 'Unknown error');
  res.status(500).json({ error: 'Internal server error' });
}
