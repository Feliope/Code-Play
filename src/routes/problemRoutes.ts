import { Router } from 'express';
import { createProblem, getProblemByClass, getProblemById, submitSolution } from '../controllers/problemController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.post('/create', createProblem);
router.get('/:id', getProblemById);
router.get('/class/:className', getProblemByClass);
router.post('/:id/submit', authenticateToken, submitSolution);

export default router;