import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';

export const getGoals = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const goals = await prisma.studyGoal.findMany({
      where: { userId: req.user.id },
      orderBy: { targetDate: 'asc' },
    });
    return res.json(goals);
  } catch (error) {
    console.error('Fetch Goals Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve goals list' });
  }
};

export const createGoal = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { title, type, target, targetDate } = req.body;

  if (!title || !type || !target || !targetDate) {
    return res.status(400).json({ error: 'Title, Type, Target value, and Target Date are required' });
  }

  try {
    const goal = await prisma.studyGoal.create({
      data: {
        userId: req.user.id,
        title,
        type, // FOCUS_HOURS, POMODOROS, SUBJECT_STUDY, STREAK
        target: parseFloat(target),
        targetDate: new Date(targetDate),
        current: 0,
        completed: false,
      },
    });
    return res.status(201).json(goal);
  } catch (error) {
    console.error('Create Goal Error:', error);
    return res.status(500).json({ error: 'Failed to create goal' });
  }
};

export const updateGoal = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  const { current, completed } = req.body;

  try {
    const existingGoal = await prisma.studyGoal.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingGoal) {
      return res.status(404).json({ error: 'Goal not found or access denied' });
    }

    const updatedGoal = await prisma.studyGoal.update({
      where: { id },
      data: {
        current: current !== undefined ? parseFloat(current) : undefined,
        completed: completed !== undefined ? !!completed : undefined,
      },
    });
    return res.json(updatedGoal);
  } catch (error) {
    console.error('Update Goal Error:', error);
    return res.status(500).json({ error: 'Failed to update goal status' });
  }
};

export const deleteGoal = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;

  try {
    const goal = await prisma.studyGoal.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    await prisma.studyGoal.delete({ where: { id } });
    return res.json({ message: 'Goal deleted successfully' });
  } catch (error) {
    console.error('Delete Goal Error:', error);
    return res.status(500).json({ error: 'Failed to delete goal' });
  }
};

export const getAchievements = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const achievements = await prisma.achievement.findMany({
      where: { userId: req.user.id },
      orderBy: { unlockedAt: 'desc' },
    });
    return res.json(achievements);
  } catch (error) {
    console.error('Fetch Achievements Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve achievements' });
  }
};
