import { Router } from 'express';
import { getSubjects, createSubject, updateSubject, deleteSubject } from '../controllers/subject.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken as any);

router.get('/', getSubjects as any);
router.post('/', createSubject as any);
router.put('/:id', updateSubject as any);
router.delete('/:id', deleteSubject as any);

export default router;
