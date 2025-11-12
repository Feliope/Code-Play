import { Router } from 'express';
import { createProblem, getProblemByClass, getProblemById } from '../controllers/problemController';

const router = Router();

router.post('/create', createProblem);
router.get('/:id', getProblemById);
router.get('/class/:className', getProblemByClass);

export default router;