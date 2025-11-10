import { Router } from 'express';
import { assignTrophyToUser, registerTrophy, listTrophies } from '../controllers/trophyController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.post('/register', registerTrophy);
router.post('/assign', authenticateToken, assignTrophyToUser);
router.get('/list', listTrophies);

export default router;