import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import {
  getCorrelationMatrix,
  getPerformancePrediction,
  getHabitsDiscovered,
  getBurnoutAnalysis,
  getAcademicHealthScore
} from '../services/analytics.service';
import { generateAIInsights } from '../services/gemini.service';

export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.id;

  try {
    const allSessions = await prisma.studySession.findMany({
      where: { userId },
      include: { subject: true },
      orderBy: { startTime: 'desc' }
    });

    const pomodoros = await prisma.pomodoroSession.findMany({
      where: { userId, completed: true }
    });

    const subjects = await prisma.subject.findMany({
      where: { userId }
    });

    // 1. Calculate Streaks
    const studyDates = new Set(
      allSessions.map(s => s.startTime.toISOString().split('T')[0])
    );
    
    let currentStreak = 0;
    let checkDate = new Date();
    // Normalize checkDate to midnight for local time comparison
    checkDate.setHours(0, 0, 0, 0);

    // If student hasn't studied today, check starting from yesterday to allow continuation
    const todayStr = checkDate.toISOString().split('T')[0];
    if (!studyDates.has(todayStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (studyDates.has(dateStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // 2. Study durations (Today, Week, Month)
    const now = new Date();
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const startOfWeek = new Date(); startOfWeek.setDate(now.getDate() - now.getDay()); startOfWeek.setHours(0,0,0,0);
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);

    const studyTodayMins = allSessions
      .filter(s => s.startTime >= todayStart)
      .reduce((acc, curr) => acc + curr.duration, 0);

    const studyThisWeekMins = allSessions
      .filter(s => s.startTime >= startOfWeek)
      .reduce((acc, curr) => acc + curr.duration, 0);

    const studyThisMonthMins = allSessions
      .filter(s => s.startTime >= startOfMonth)
      .reduce((acc, curr) => acc + curr.duration, 0);

    // 3. Subject distribution (duration-based)
    const subjectDistribution = subjects.map(sub => {
      const mins = allSessions
        .filter(s => s.subjectId === sub.id)
        .reduce((acc, curr) => acc + curr.duration, 0);
      return {
        subjectName: sub.name,
        color: sub.color,
        hours: parseFloat((mins / 60).toFixed(1)),
      };
    });

    // 4. Heatmap data (last 30 days)
    const heatmap: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      heatmap[dateStr] = 0;
    }

    allSessions.forEach(s => {
      const dateStr = s.startTime.toISOString().split('T')[0];
      if (heatmap[dateStr] !== undefined) {
        heatmap[dateStr] += s.duration; // accumulated minutes
      }
    });

    const formattedHeatmap = Object.entries(heatmap).map(([date, minutes]) => ({
      date,
      hours: parseFloat((minutes / 60).toFixed(1)),
    }));

    // 5. Environment metrics
    const environments = ['HOME', 'LIBRARY', 'CAFE', 'OTHER'];
    const environmentStats = environments.map(env => {
      const envSessions = allSessions.filter(s => s.environment === env);
      const avgProd = envSessions.length > 0
        ? envSessions.reduce((acc, curr) => acc + curr.productivityRating, 0) / envSessions.length
        : 0;
      const avgDistractions = envSessions.length > 0
        ? envSessions.reduce((acc, curr) => acc + curr.distractions, 0) / envSessions.length
        : 0;

      return {
        environment: env,
        sessionCount: envSessions.length,
        averageProductivity: parseFloat(avgProd.toFixed(1)),
        averageDistractions: parseFloat(avgDistractions.toFixed(1)),
      };
    });

    // 6. Overall average focus and duration metrics
    const totalSessions = allSessions.length;
    const avgDuration = totalSessions > 0
      ? allSessions.reduce((acc, curr) => acc + curr.duration, 0) / totalSessions
      : 0;

    const avgFocusScore = pomodoros.length > 0
      ? pomodoros.reduce((acc, curr) => acc + curr.focusScore, 0) / pomodoros.length
      : 0;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { academicHealthScore: true }
    });

    return res.json({
      currentStreak,
      studyTodayHours: parseFloat((studyTodayMins / 60).toFixed(1)),
      studyThisWeekHours: parseFloat((studyThisWeekMins / 60).toFixed(1)),
      studyThisMonthHours: parseFloat((studyThisMonthMins / 60).toFixed(1)),
      averageSessionDuration: Math.round(avgDuration),
      averageFocusScore: Math.round(avgFocusScore),
      academicHealthScore: user?.academicHealthScore || 100,
      subjectDistribution,
      heatmap: formattedHeatmap,
      environmentStats,
    });
  } catch (error) {
    console.error('Fetch Dashboard Stats Error:', error);
    return res.status(500).json({ error: 'Failed to compile dashboard metrics' });
  }
};

export const getAnalyticsCorrelations = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const data = await getCorrelationMatrix(req.user.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load correlation stats' });
  }
};

export const getAnalyticsPredictions = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const data = await getPerformancePrediction(req.user.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load grade prediction models' });
  }
};

export const getAnalyticsHabits = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const data = await getHabitsDiscovered(req.user.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch habit findings' });
  }
};

export const getAnalyticsBurnout = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const data = await getBurnoutAnalysis(req.user.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to calculate stress parameters' });
  }
};

export const getAnalyticsAIInsights = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const data = await generateAIInsights(req.user.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to generate study recommendations' });
  }
};

export const getAcademicHealth = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const score = await getAcademicHealthScore(req.user.id);
    return res.json({ academicHealthScore: score });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to calculate health score' });
  }
};

export const exportReport = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.id;

  try {
    const sessions = await prisma.studySession.findMany({
      where: { userId },
      include: { subject: true },
      orderBy: { startTime: 'asc' }
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=study_report_${Date.now()}.csv`);

    let csvContent = 'Date,Subject Code,Subject Name,Start Time,End Time,Duration (Min),Productivity (1-5),Mood,Environment,Distractions\n';
    sessions.forEach(s => {
      const date = s.startTime.toISOString().split('T')[0];
      const start = s.startTime.toLocaleTimeString();
      const end = s.endTime.toLocaleTimeString();
      const escapedSubjectName = `"${s.subject.name.replace(/"/g, '""')}"`;
      csvContent += `${date},${s.subject.code || ''},${escapedSubjectName},${start},${end},${s.duration},${s.productivityRating},${s.mood},${s.environment},${s.distractions}\n`;
    });

    return res.status(200).send(csvContent);
  } catch (error) {
    console.error('Export CSV Error:', error);
    return res.status(500).json({ error: 'Failed to compile CSV file' });
  }
};
