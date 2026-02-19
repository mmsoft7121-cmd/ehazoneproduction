import { Router, Request, Response, NextFunction } from 'express';
import { PolicyService } from '../services/PolicyService.js';
import { adminOnlyMiddleware, authMiddleware } from '../middleware/auth.js';
import { validate, PolicyCreateSchema, PolicyUpdateSchema } from '../utils/validation.js';

export const createPolicyRoutes = (policyService: PolicyService) => {
  const router = Router();

  router.post(
    '/',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(PolicyCreateSchema, req.body);
        const policy = await policyService.createPolicy(body);
        res.status(201).json({ success: true, data: policy, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const siteId = typeof req.query.siteId === 'string' ? req.query.siteId : undefined;
      const policies = await policyService.listPolicies(siteId);
      res.json({ success: true, data: policies, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:policyId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const policy = await policyService.getPolicy(req.params.policyId);
      res.json({ success: true, data: policy, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/:policyId',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(PolicyUpdateSchema, req.body);
        const policy = await policyService.updatePolicy(req.params.policyId, body);
        res.json({ success: true, data: policy, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    '/:policyId',
    authMiddleware,
    adminOnlyMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await policyService.deletePolicy(req.params.policyId);
        res.json({ success: true, data: result, timestamp: new Date().toISOString() });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
};
