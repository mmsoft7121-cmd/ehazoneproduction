import { Router, Request, Response, NextFunction } from 'express';
import { SiteService } from '../services/SiteService.js';
import { adminOnlyMiddleware, authMiddleware } from '../middleware/auth.js';
import { validate, SiteCreateSchema, SiteUpdateSchema } from '../utils/validation.js';

export const createSiteRoutes = (siteService: SiteService) => {
  const router = Router();

  router.post(
    '/',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(SiteCreateSchema, req.body);
        const site = await siteService.createSite(body);
        res.status(201).json({ success: true, data: site, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/', authMiddleware, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const sites = await siteService.listSites();
      res.json({ success: true, data: sites, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:siteId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const site = await siteService.getSite(req.params.siteId);
      res.json({ success: true, data: site, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/:siteId',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(SiteUpdateSchema, req.body);
        const site = await siteService.updateSite(req.params.siteId, body);
        res.json({ success: true, data: site, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    '/:siteId',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await siteService.deleteSite(req.params.siteId);
        res.json({ success: true, data: result, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
};
