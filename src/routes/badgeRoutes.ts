import { Router } from 'express';
import { assignBadgeToUser, listBadges, registerBadge } from '../controllers/badgeController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.post('/register', registerBadge);
router.post('/assign', authenticateToken, assignBadgeToUser);
router.get('/list', listBadges)

export default router;