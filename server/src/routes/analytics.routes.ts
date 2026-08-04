import { Router } from 'express';
import { 
  getDashboardStats, 
  getAnalyticsCorrelations, 
  getAnalyticsPredictions, 
  getAnalyticsHabits, 
  getAnalyticsBurnout, 
  getAnalyticsAIInsights,
  getAcademicHealth,
  exportReport
} from '../controllers/analytics.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken as any);

router.get('/dashboard', getDashboardStats as any);
router.get('/correlation', getAnalyticsCorrelations as any);
router.get('/prediction', getAnalyticsPredictions as any);
router.get('/habits', getAnalyticsHabits as any);
router.get('/burnout', getAnalyticsBurnout as any);
router.get('/ai-insights', getAnalyticsAIInsights as any);
router.get('/health-score', getAcademicHealth as any);
router.get('/export', exportReport as any);

export default router;
