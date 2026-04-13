import { Router } from 'express';
import { registerUser, loginUser, getUserProfile, updateUserProfile, listInventory, listBadgesUser, listTrophiesUser, equipItem } from '../controllers/userController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', authenticateToken, getUserProfile);
router.patch('/profile', authenticateToken, updateUserProfile);
router.get('/inventory', authenticateToken, listInventory);
router.get('/badges', authenticateToken, listBadgesUser);
router.get('/trophies', authenticateToken, listTrophiesUser);
router.patch('/inventory/equip', authenticateToken, equipItem);


export default router;