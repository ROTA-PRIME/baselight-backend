import { Request, Response, NextFunction } from 'express';

/**
 * Simple API key middleware for admin-only routes.
 * Set ADMIN_API_KEY in your environment to enable.
 */
export function requireAdminKey(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const adminKey = process.env.ADMIN_API_KEY;

  // If no key is configured, skip auth (dev mode)
  if (!adminKey) {
    next();
    return;
  }

  const provided = req.headers['x-api-key'];
  if (provided !== adminKey) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  next();
}
