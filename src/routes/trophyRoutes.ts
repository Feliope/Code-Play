import { Router } from 'express';
import { registerTrophy, listTrophies } from '../controllers/trophyController';

const router = Router();

router.post('/register', registerTrophy);
router.get('/list', listTrophies);

export default router;