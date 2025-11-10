import { Router } from 'express';
import { getItems, purchaseItem, registerItem } from '../controllers/itemController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.post('/register', registerItem);
router.get('/list', getItems);
router.post('/purchase', authenticateToken, purchaseItem);

export default router;