import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import * as sorobanService from '../services/sorobanService';

const prisma = new PrismaClient();

const RegisterSchema = z.object({
  maintainer: z.string().min(56).max(56),
  name: z.string().min(1).max(64),
  repoUrl: z.string().url(),
});

export async function listProjects(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Math.min(Number(req.query.limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { pool: true },
      }),
      prisma.project.count(),
    ]);

    res.json({ data: projects, total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function getProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { pool: true },
    });

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    res.json(project);
  } catch (err) {
    next(err);
  }
}

export async function registerProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = RegisterSchema.parse(req.body);
    const xdr = await sorobanService.buildRegisterProject(
      body.maintainer,
      body.name,
      body.repoUrl
    );
    res.json({ xdr });
  } catch (err) {
    next(err);
  }
}

export async function getProjectFunders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const events = await prisma.fundingEvent.findMany({
      where: {
        projectId: req.params.id,
        eventType: 'Funded',
      },
      orderBy: { timestamp: 'desc' },
    });

    // Aggregate by funder address
    const fundersMap = new Map<string, bigint>();
    for (const e of events) {
      if (!e.funder) continue;
      fundersMap.set(e.funder, (fundersMap.get(e.funder) ?? 0n) + e.amountXlm);
    }

    const funders = Array.from(fundersMap.entries()).map(([address, totalXlm]) => ({
      address,
      totalXlm: totalXlm.toString(),
    }));

    res.json({ data: funders });
  } catch (err) {
    next(err);
  }
}
