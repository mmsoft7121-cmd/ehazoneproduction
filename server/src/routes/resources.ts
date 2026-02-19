import { Router, Request, Response, NextFunction } from 'express';
import { ResourceService } from '../services/ResourceService.js';
import { adminOnlyMiddleware, authMiddleware } from '../middleware/auth.js';
import { validate, ResourceCreateSchema, ResourceUpdateSchema } from '../utils/validation.js';

export const createResourceRoutes = (resourceService: ResourceService) => {
  const router = Router();

  router.post(
    '/',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(ResourceCreateSchema, req.body);
        const resource = await resourceService.createResource(body);
        res.status(201).json({ success: true, data: resource, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const siteId = typeof req.query.siteId === 'string' ? req.query.siteId : undefined;
      const resources = await resourceService.listResources(siteId);
      res.json({ success: true, data: resources, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:resourceId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resource = await resourceService.getResource(req.params.resourceId);
      res.json({ success: true, data: resource, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/:resourceId',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(ResourceUpdateSchema, req.body);
        const resource = await resourceService.updateResource(req.params.resourceId, body);
        res.json({ success: true, data: resource, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    '/:resourceId',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await resourceService.deleteResource(req.params.resourceId);
        res.json({ success: true, data: result, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
};
