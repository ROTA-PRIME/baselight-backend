import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import * as sorobanService from '../services/sorobanService';

const prisma = new PrismaClient();

const FundSchema = z.object({
  funder: z.string().min(56).max(56),
  projectId: z.string().min(1),
  amountXlm: z.string().regex(/^\d+$/),
});

const WithdrawSchema = z.object({
  maintainer: z.string().min(56).max(56),
  projectId: z.string().min(1),
});

const RefundSchema = z.object({
  funder: z.string().min(56).max(56),
  projectId: z.string().min(1),
});

export async function listPools(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const pools = await prisma.pool.findMany({
      where: { status: 'Open' },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: pools });
  } catch (err) {
    next(err);
  }
}

export async function getPool(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const pool = await prisma.pool.findUnique({
      where: { projectId: req.params.project_id },
    });

    if (!pool) {
      res.status(404).json({ error: 'Pool not found' });
      return;
    }

    res.json(pool);
  } catch (err) {
    next(err);
  }
}

export async function fundPool(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = FundSchema.parse(req.body);
    const xdr = await sorobanService.buildFund(
      body.funder,
      body.projectId,
      BigInt(body.amountXlm)
    );
    res.json({ xdr });
  } catch (err) {
    next(err);
  }
}

export async function withdrawPool(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = WithdrawSchema.parse(req.body);
    const xdr = await sorobanService.buildWithdraw(body.maintainer, body.projectId);
    res.json({ xdr });
  } catch (err) {
    next(err);
  }
}

export async function refundPool(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = RefundSchema.parse(req.body);
    const xdr = await sorobanService.buildRefund(body.funder, body.projectId);
    res.json({ xdr });
  } catch (err) {
    next(err);
  }
}
