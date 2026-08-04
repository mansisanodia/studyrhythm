import { Router } from 'express';
import { getGoals, createGoal, updateGoal, deleteGoal, getAchievements } from '../controllers/goal.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken as any);

router.get('/', getGoals as any);
router.post('/', createGoal as any);
router.put('/:id', updateGoal as any);
router.delete('/:id', deleteGoal as any);

router.get('/achievements', getAchievements as any);

export default router;
