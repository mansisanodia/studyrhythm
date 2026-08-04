import { Router } from 'express';
import { 
  getStudySessions, 
  createStudySession, 
  deleteStudySession, 
  getPomodoros, 
  createPomodoroSession,
  getTodaySummary
} from '../controllers/study.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken as any);

// Study Session routes
router.get('/sessions', getStudySessions as any);
router.post('/sessions', createStudySession as any);
router.delete('/sessions/:id', deleteStudySession as any);

// Pomodoro routes
router.get('/pomodoros', getPomodoros as any);
router.post('/pomodoros', createPomodoroSession as any);

// Daily summary
router.get('/today', getTodaySummary as any);

export default router;
