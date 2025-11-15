import { Router } from 'express';
import { listBadges, registerBadge } from '../controllers/badgeController';

const router = Router();

router.post('/register', registerBadge);
router.get('/list', listBadges)

export default router;