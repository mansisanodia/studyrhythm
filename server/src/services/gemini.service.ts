import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '../index';

const API_KEY = process.env.GEMINI_API_KEY || '';

// Initialize Gemini if key is provided
let ai: GoogleGenerativeAI | null = null;
if (API_KEY) {
  ai = new GoogleGenerativeAI(API_KEY);
}

export interface AIInsights {
  weeklySummary: string;
  recommendations: string[];
  revisionPlan: {
    day: string;
    task: string;
    duration: number;
    subject: string;
  }[];
}

/**
 * Generates personalized AI insights using the Gemini API.
 * Falls back to rule-based generation if no API key is set.
 */
export async function generateAIInsights(userId: string): Promise<AIInsights> {
  // Fetch student data for context
  const subjects = await prisma.subject.findMany({
    where: { userId },
    include: { studySessions: true, exams: true }
  });

  const recentSessions = await prisma.studySession.findMany({
    where: { userId },
    orderBy: { startTime: 'desc' },
    take: 15,
    include: { subject: true }
  });

  const upcomingExams = await prisma.exam.findMany({
    where: {
      userId,
      date: { gte: new Date() }
    },
    include: { subject: true },
    orderBy: { date: 'asc' }
  });

  // Calculate stats to build a context string
  const totalStudyMinutes = recentSessions.reduce((acc, curr) => acc + curr.duration, 0);
  const totalStudyHours = parseFloat((totalStudyMinutes / 60).toFixed(1));

  // Subject distribution
  const studyBySubject: Record<string, number> = {};
  recentSessions.forEach(s => {
    studyBySubject[s.subject.name] = (studyBySubject[s.subject.name] || 0) + s.duration;
  });

  const subjectPercentages = Object.entries(studyBySubject).map(([name, mins]) => {
    return `${name}: ${Math.round((mins / (totalStudyMinutes || 1)) * 100)}%`;
  }).join(', ');

  const distractionRate = recentSessions.length > 0
    ? recentSessions.reduce((acc, s) => acc + s.distractions, 0) / recentSessions.length
    : 0;

  // Let's call Gemini API if online
  if (ai) {
    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const prompt = `
        You are an elite academic performance coach analyzing a student's study habits and exams.
        Here is the student's study profile for the last two weeks:
        - Total Study Time: ${totalStudyHours} hours
        - Subject Study Distribution: ${subjectPercentages || 'None logged yet'}
        - Average session distraction rate: ${distractionRate.toFixed(1)} interruptions per session
        - Upcoming Exam deadlines: ${upcomingExams.map(e => `${e.title} in ${e.subject.name} on ${e.date.toDateString()}`).join('; ')}
        
        Generate a JSON output matching this schema:
        {
          "weeklySummary": "A concise paragraph summarizing their performance, calling out highlights and areas of concern (e.g. focusing too much on one subject, ignoring upcoming exams, distraction levels).",
          "recommendations": ["A list of 3 actionable study recommendations (e.g. 'Study CS before 6 PM to beat evening fatigue', 'Shift Calculus study to the library to reduce distractions')."],
          "revisionPlan": [
            { "day": "Monday", "task": "Task details", "duration": 45, "subject": "Subject Name" },
            { "day": "Tuesday", "task": "Task details", "duration": 60, "subject": "Subject Name" }
          ]
        }
        
        Provide only the raw JSON. No markdown code blocks, no trailing whitespace.
      `;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      
      // Clean potential JSON markdown blocks
      const cleanJsonStr = text.replace(/^```json\s*/i, '').replace(/```$/, '');
      const parsed = JSON.parse(cleanJsonStr);
      return parsed;
    } catch (err) {
      console.error('Gemini API call failed, using rule-based fallback:', err);
    }
  }

  // Smart Heuristic Fallback Engine
  const recommendations: string[] = [];
  const revisionPlan: any[] = [];

  // Generate recommendations based on stats
  if (distractionRate > 2) {
    recommendations.push('Transfer your high-intensity study blocks to the LIBRARY; your distraction rate is currently high.');
  } else {
    recommendations.push('Maintain your library sessions; your focus levels are in the top 10% of students.');
  }

  // Find subject with upcoming exam
  if (upcomingExams.length > 0) {
    const nextExam = upcomingExams[0];
    recommendations.push(`Prioritize ${nextExam.subject.name} immediately. The ${nextExam.title} is scheduled for ${nextExam.date.toLocaleDateString()}.`);
    
    revisionPlan.push({
      day: 'Monday',
      task: `Review notes on weak subtopics for ${nextExam.subject.name}`,
      duration: 60,
      subject: nextExam.subject.name
    });
    revisionPlan.push({
      day: 'Wednesday',
      task: `Solve mock quiz for ${nextExam.subject.name} under timed conditions`,
      duration: 45,
      subject: nextExam.subject.name
    });
  } else {
    recommendations.push('Create a study goal for next week to maintain a balanced learning cadence.');
  }

  // Find neglected subjects
  const studyHoursBySubject = Object.entries(studyBySubject);
  if (subjects.length > studyHoursBySubject.length) {
    const studiedIds = recentSessions.map(s => s.subjectId);
    const neglected = subjects.find(s => !studiedIds.includes(s.id));
    if (neglected) {
      recommendations.push(`You haven't logged any study sessions for "${neglected.name}" recently. Allocate 45 minutes to it tomorrow.`);
      revisionPlan.push({
        day: 'Friday',
        task: `Introduction and foundational concepts review`,
        duration: 45,
        subject: neglected.name
      });
    }
  }

  // General filler for plans if empty
  if (revisionPlan.length === 0) {
    revisionPlan.push({
      day: 'Tuesday',
      task: 'Practice session on core concepts',
      duration: 45,
      subject: subjects[0]?.name || 'General Study'
    });
  }

  // Summary builder
  let weeklySummary = `You logged ${totalStudyHours} hours of focus time this week. `;
  if (studyHoursBySubject.length > 0) {
    const topSubject = studyHoursBySubject.sort((a, b) => b[1] - a[1])[0][0];
    weeklySummary += `Your study blocks were heavily focused on ${topSubject}. `;
  }
  if (upcomingExams.length > 0) {
    weeklySummary += `With ${upcomingExams.length} upcoming exams, shifting your emphasis to revision cycles is highly recommended.`;
  } else {
    weeklySummary += `Ensure you log daily sessions to keep your active streaks going.`;
  }

  return {
    weeklySummary,
    recommendations: recommendations.slice(0, 3),
    revisionPlan
  };
}
