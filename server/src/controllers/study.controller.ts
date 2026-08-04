import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';

export const getStudySessions = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const sessions = await prisma.studySession.findMany({
      where: { userId: req.user.id },
      include: { subject: true },
      orderBy: { startTime: 'desc' },
    });
    return res.json(sessions);
  } catch (error) {
    console.error('Fetch Sessions Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve study sessions' });
  }
};

export const createStudySession = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { subjectId, startTime, endTime, mood, difficulty, productivityRating, environment, distractions, notes, tags } = req.body;

  if (!subjectId || !startTime || !endTime) {
    return res.status(400).json({ error: 'Subject ID, Start Time, and End Time are required' });
  }

  try {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const duration = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60))); // duration in minutes

    const session = await prisma.studySession.create({
      data: {
        userId: req.user.id,
        subjectId,
        startTime: start,
        endTime: end,
        duration,
        mood: mood || 'FOCUSED',
        difficulty: difficulty || 'MEDIUM',
        productivityRating: productivityRating ? parseInt(productivityRating) : 4,
        environment: environment || 'HOME',
        distractions: distractions ? parseInt(distractions) : 0,
        notes,
        tags,
      },
      include: { subject: true }
    });

    // Award Achievements & check Streaks (We will add helper calls here)
    await updateStudyGoalsProgress(req.user.id, duration, 'FOCUS_HOURS');
    await checkAndAwardAchievements(req.user.id);

    return res.status(201).json(session);
  } catch (error) {
    console.error('Create Session Error:', error);
    return res.status(500).json({ error: 'Failed to log study session' });
  }
};

export const deleteStudySession = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;

  try {
    const session = await prisma.studySession.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!session) {
      return res.status(404).json({ error: 'Study session not found' });
    }

    await prisma.studySession.delete({ where: { id } });
    return res.json({ message: 'Study session deleted successfully' });
  } catch (error) {
    console.error('Delete Session Error:', error);
    return res.status(500).json({ error: 'Failed to delete study session' });
  }
};

export const getPomodoros = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pomodoros = await prisma.pomodoroSession.findMany({
      where: { userId: req.user.id },
      orderBy: { startTime: 'desc' },
    });
    return res.json(pomodoros);
  } catch (error) {
    console.error('Fetch Pomodoros Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve pomodoro history' });
  }
};

export const createPomodoroSession = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { startTime, endTime, completed, distractions } = req.body;

  if (!startTime || !endTime) {
    return res.status(400).json({ error: 'Start and end times are required' });
  }

  try {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const duration = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60)));
    const distractionCount = distractions ? parseInt(distractions) : 0;
    const isCompleted = completed === undefined ? true : !!completed;

    // Smart Focus Score Formula
    // Focus = Duration - Interruptions + Completion + Productivity
    const completionBonus = isCompleted ? 20 : 0;
    const productivityVal = isCompleted ? 5 : 2; // Default mock rating
    const rawFocus = duration - distractionCount + completionBonus + productivityVal;
    
    // Scale focus score to be out of 100 for UI neatness
    // Standard Pomodoro is 25 min. Max rawFocus: 25 - 0 + 20 + 5 = 50. Scale factor ~ 2.
    const focusScore = Math.max(0, Math.min(100, Math.round(rawFocus * 2)));

    const pomodoro = await prisma.pomodoroSession.create({
      data: {
        userId: req.user.id,
        startTime: start,
        endTime: end,
        duration,
        completed: isCompleted,
        distractions: distractionCount,
        focusScore,
      },
    });

    if (isCompleted) {
      await updateStudyGoalsProgress(req.user.id, 1, 'POMODOROS');
    }

    return res.status(201).json(pomodoro);
  } catch (error) {
    console.error('Create Pomodoro Error:', error);
    return res.status(500).json({ error: 'Failed to log Pomodoro session' });
  }
};

export const getTodaySummary = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const studySessions = await prisma.studySession.findMany({
      where: {
        userId: req.user.id,
        startTime: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    });

    const pomodoros = await prisma.pomodoroSession.findMany({
      where: {
        userId: req.user.id,
        startTime: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    });

    const totalStudyMinutes = studySessions.reduce((acc, curr) => acc + curr.duration, 0);
    const completedPomodoros = pomodoros.filter(p => p.completed).length;
    const avgProductivity = studySessions.length > 0
      ? studySessions.reduce((acc, curr) => acc + curr.productivityRating, 0) / studySessions.length
      : 0;

    const totalDistractions = studySessions.reduce((acc, curr) => acc + curr.distractions, 0) +
      pomodoros.reduce((acc, curr) => acc + curr.distractions, 0);

    return res.json({
      studyHours: parseFloat((totalStudyMinutes / 60).toFixed(2)),
      completedPomodoros,
      averageProductivity: parseFloat(avgProductivity.toFixed(1)),
      totalDistractions,
    });
  } catch (error) {
    console.error('Fetch Today Summary Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve daily summary' });
  }
};

// Helper function to update study goal progress
async function updateStudyGoalsProgress(userId: string, value: number, type: string) {
  try {
    const activeGoals = await prisma.studyGoal.findMany({
      where: {
        userId,
        type,
        completed: false,
        targetDate: { gte: new Date() }
      }
    });

    for (const goal of activeGoals) {
      let increment = value;
      if (type === 'FOCUS_HOURS') {
        increment = value / 60; // minutes to hours
      }

      const newCurrent = goal.current + increment;
      const completed = newCurrent >= goal.target;

      await prisma.studyGoal.update({
        where: { id: goal.id },
        data: {
          current: Math.min(goal.target, newCurrent),
          completed,
        }
      });

      if (completed) {
        // Create an achievement-unlocked style notification
        await prisma.notification.create({
          data: {
            userId,
            title: 'Goal Achieved!',
            message: `Congratulations! You completed your goal: "${goal.title}"`,
            type: 'REMINDER',
          }
        });
      }
    }
  } catch (err) {
    console.error('Error updating goals progress:', err);
  }
}

// Helper to check and award achievements based on stats
async function checkAndAwardAchievements(userId: string) {
  try {
    const sessionCount = await prisma.studySession.count({ where: { userId } });
    const pomodoroCount = await prisma.pomodoroSession.count({ where: { userId, completed: true } });

    const achievementsToAward = [];

    if (sessionCount >= 1) {
      achievementsToAward.push({
        key: 'FIRST_STUDY',
        name: 'First Pulse',
        description: 'Log your first study session.'
      });
    }

    if (pomodoroCount >= 10) {
      achievementsToAward.push({
        key: 'FOCUS_KING',
        name: 'Focus King',
        description: 'Complete 10 Pomodoro focus blocks.'
      });
    }

    // Award any that haven't been unlocked yet
    for (const ach of achievementsToAward) {
      const alreadyHas = await prisma.achievement.findFirst({
        where: { userId, key: ach.key }
      });

      if (!alreadyHas) {
        await prisma.achievement.create({
          data: {
            userId,
            key: ach.key,
            name: ach.name,
            description: ach.description,
          }
        });

        await prisma.notification.create({
          data: {
            userId,
            title: 'Achievement Unlocked!',
            message: `You earned a badge: "${ach.name}" - ${ach.description}`,
            type: 'ACHIEVEMENT',
          }
        });
      }
    }
  } catch (err) {
    console.error('Error checking achievements:', err);
  }
}
