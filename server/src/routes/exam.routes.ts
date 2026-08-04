import { Router } from 'express';
import { getExams, createExam, updateExam, deleteExam } from '../controllers/exam.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken as any);

router.get('/', getExams as any);
router.post('/', createExam as any);
router.put('/:id', updateExam as any);
router.delete('/:id', deleteExam as any);

export default router;
