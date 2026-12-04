import { Router } from 'express';
import { subscribe } from '@/controllers/newsletterController';
import { crudRateLimiter } from '@/middlewares/rateLimiter';

const router = Router();

router.post('/', crudRateLimiter, subscribe);

export default router;
