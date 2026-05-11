import { Router } from 'express';
import {
  listProjects,
  getProject,
  registerProject,
  getProjectFunders,
} from '../controllers/projectsController';

export const projectsRouter = Router();

projectsRouter.get('/', listProjects);
projectsRouter.get('/:id', getProject);
projectsRouter.post('/register', registerProject);
projectsRouter.get('/:id/funders', getProjectFunders);
