import { Router } from 'express';
import { register, login, refresh, getProfile } from '../controllers/auth.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.get('/profile', authenticateToken as any, getProfile as any);

export default router;
