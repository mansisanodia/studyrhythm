import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database with realistic academic data...');

  // Clean existing database
  await prisma.notification.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.studyGoal.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.pomodoroSession.deleteMany();
  await prisma.studySession.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // Create Test User
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await prisma.user.create({
    data: {
      email: 'test@studyrhythm.com',
      name: 'Alex Mercer',
      password: passwordHash,
      academicHealthScore: 88,
    },
  });

  console.log(`Created user: ${user.email}`);

  // Create Subjects
  const subjectsData = [
    { name: 'Calculus III', code: 'MATH301', semester: 'Fall 2026', credits: 4, teacher: 'Dr. Evelyn Carter', targetGrade: 'A', color: '#6366F1', priority: 'HIGH' },
    { name: 'Quantum Physics', code: 'PHYS302', semester: 'Fall 2026', credits: 4, teacher: 'Prof. Marcus Vance', targetGrade: 'A-', color: '#3B82F6', priority: 'HIGH' },
    { name: 'Organic Chemistry', code: 'CHEM201', semester: 'Fall 2026', credits: 3, teacher: 'Dr. Sarah Jenkins', targetGrade: 'B+', color: '#10B981', priority: 'MEDIUM' },
    { name: 'Algorithms & Data Structures', code: 'CS251', semester: 'Fall 2026', credits: 3, teacher: 'Prof. Alan Turing', targetGrade: 'A', color: '#8B5CF6', priority: 'HIGH' },
    { name: 'Creative Writing', code: 'ENG150', semester: 'Fall 2026', credits: 2, teacher: 'Dr. Maya Angelou', targetGrade: 'A', color: '#EC4899', priority: 'LOW' }
  ];

  const subjects = [];
  for (const s of subjectsData) {
    const createdSubject = await prisma.subject.create({
      data: {
        ...s,
        userId: user.id,
        examDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * (15 + Math.floor(Math.random() * 15))), // 15-30 days from now
      }
    });
    subjects.push(createdSubject);
  }
  console.log(`Created ${subjects.length} subjects.`);

  // Generate 30 Days of Study History
  const now = new Date();
  const studySessions = [];
  const pomodoroSessions = [];

  const environments = ['HOME', 'LIBRARY', 'CAFE', 'OTHER'];
  const moods = ['FOCUSED', 'HAPPY', 'CALM', 'TIRED', 'STRESSED', 'BORED'];

  // Seed study sessions
  for (let i = 30; i >= 0; i--) {
    const currentDate = new Date(now);
    currentDate.setDate(now.getDate() - i);

    // Skip some days (20% chance of no study)
    if (Math.random() < 0.2) continue;

    // Study 1-3 times a day
    const sessionsCount = Math.floor(Math.random() * 3) + 1;
    for (let j = 0; j < sessionsCount; j++) {
      const subject = subjects[Math.floor(Math.random() * subjects.length)];
      
      // Determine productivity dynamically based on time and distraction
      const hour = 8 + Math.floor(Math.random() * 14); // 8 AM to 10 PM
      const start = new Date(currentDate);
      start.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

      // Duration: 25 to 120 minutes
      const duration = 30 + Math.floor(Math.random() * 90);
      const end = new Date(start.getTime() + duration * 60 * 1000);

      // Environment effects
      const env = environments[Math.floor(Math.random() * environments.length)];
      let distractions = Math.floor(Math.random() * 4);
      if (env === 'CAFE') distractions += Math.floor(Math.random() * 3);
      if (env === 'LIBRARY') distractions = Math.max(0, distractions - 2);

      // Productivity score: higher if fewer distractions, lower if tired/stressed mood
      const mood = moods[Math.floor(Math.random() * moods.length)];
      let productivity = 4;
      if (distractions > 2) productivity -= 1;
      if (mood === 'TIRED' || mood === 'BORED') productivity -= 1;
      if (mood === 'FOCUSED') productivity += 1;
      productivity = Math.max(1, Math.min(5, productivity));

      const difficulty = Math.random() > 0.6 ? 'HARD' : Math.random() > 0.3 ? 'MEDIUM' : 'EASY';

      studySessions.push({
        userId: user.id,
        subjectId: subject.id,
        startTime: start,
        endTime: end,
        duration,
        mood,
        difficulty,
        productivityRating: productivity,
        environment: env,
        distractions,
        notes: `Reviewed chapter ${Math.floor(Math.random() * 10) + 1} for ${subject.name}`,
        tags: subject.code || 'Study',
      });
    }

    // Seed 1-2 Pomodoro sessions on study days
    const pomodoroCount = Math.floor(Math.random() * 2) + 1;
    for (let p = 0; p < pomodoroCount; p++) {
      const duration = 25;
      const start = new Date(currentDate);
      start.setHours(10 + Math.floor(Math.random() * 8), 0, 0, 0);
      const end = new Date(start.getTime() + duration * 60 * 1000);
      
      const distractions = Math.random() > 0.7 ? Math.floor(Math.random() * 3) : 0;
      const completed = distractions < 3;
      
      // Focus Score = Duration - (distractions * 5) + (completed ? 20 : 0)
      const focusScore = Math.max(0, Math.min(100, Math.floor(
        (duration / 25) * 50 - (distractions * 8) + (completed ? 30 : 0) + Math.random() * 20
      )));

      pomodoroSessions.push({
        userId: user.id,
        startTime: start,
        endTime: end,
        duration,
        completed,
        distractions,
        focusScore,
      });
    }
  }

  // Create study sessions
  await prisma.studySession.createMany({ data: studySessions });
  console.log(`Seeded ${studySessions.length} Study Sessions.`);

  // Create pomodoro sessions
  await prisma.pomodoroSession.createMany({ data: pomodoroSessions });
  console.log(`Seeded ${pomodoroSessions.length} Pomodoro Sessions.`);

  // Create Exams with positive study correlations
  const examsData = [
    { title: 'Calculus Midterm 1', type: 'MIDTERM', offsetDays: -25, maxMarks: 100, difficulty: 'HARD', confidence: 4, prepHours: 12, obtainedMarks: 88 },
    { title: 'Physics Quiz 1', type: 'QUIZ', offsetDays: -20, maxMarks: 20, difficulty: 'MEDIUM', confidence: 3, prepHours: 3, obtainedMarks: 16 },
    { title: 'Algorithms Coding Exam', type: 'EXAM', offsetDays: -15, maxMarks: 50, difficulty: 'HARD', confidence: 5, prepHours: 10, obtainedMarks: 47 },
    { title: 'Chemistry Quiz 2', type: 'QUIZ', offsetDays: -10, maxMarks: 30, difficulty: 'EASY', confidence: 4, prepHours: 2, obtainedMarks: 27 },
    { title: 'Literature Short Essay', type: 'ASSIGNMENT', offsetDays: -5, maxMarks: 100, difficulty: 'EASY', confidence: 5, prepHours: 4, obtainedMarks: 95 },
    // Future Exams
    { title: 'Quantum Physics Midterm 2', type: 'MIDTERM', offsetDays: 10, maxMarks: 100, difficulty: 'HARD', confidence: 3, prepHours: 0, obtainedMarks: null },
    { title: 'Algorithms Final Project', type: 'ASSIGNMENT', offsetDays: 12, maxMarks: 100, difficulty: 'MEDIUM', confidence: 4, prepHours: 0, obtainedMarks: null },
    { title: 'Calculus III Final Exam', type: 'FINAL', offsetDays: 20, maxMarks: 100, difficulty: 'HARD', confidence: 2, prepHours: 0, obtainedMarks: null }
  ];

  for (const e of examsData) {
    const examSubject = subjects[Math.floor(Math.random() * subjects.length)];
    const examDate = new Date(now);
    examDate.setDate(now.getDate() + e.offsetDays);

    await prisma.exam.create({
      data: {
        title: e.title,
        type: e.type,
        date: examDate,
        maxMarks: e.maxMarks,
        obtainedMarks: e.obtainedMarks,
        difficulty: e.difficulty,
        confidence: e.confidence,
        prepHours: e.prepHours,
        subjectId: examSubject.id,
        userId: user.id,
      }
    });
  }
  console.log(`Seeded ${examsData.length} exams.`);

  // Seed study goals
  const goalsData = [
    { title: 'Study 20 Hours this week', type: 'FOCUS_HOURS', target: 20, current: 14.5, targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 3) },
    { title: 'Complete 8 Pomodoros', type: 'POMODOROS', target: 8, current: 5, targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2) },
    { title: 'Focus on Calculus III', type: 'SUBJECT_STUDY', target: 5, current: 4, targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 4) },
    { title: 'Maintain 7-Day Study Streak', type: 'STREAK', target: 7, current: 6, targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 5) }
  ];

  for (const g of goalsData) {
    await prisma.studyGoal.create({
      data: {
        ...g,
        userId: user.id,
      }
    });
  }
  console.log(`Seeded ${goalsData.length} Study Goals.`);

  // Seed Achievements
  const achievements = [
    { key: 'FIRST_STUDY', name: 'First Pulse', description: 'Log your first study session.' },
    { key: 'STREAK_7', name: 'Week of Will', description: 'Maintain a 7-day studying streak.' },
    { key: 'NIGHT_OWL', name: 'Midnight Scholar', description: 'Complete a study session after 12:00 AM.' },
    { key: 'FOCUS_KING', name: 'Unbreakable Focus', description: 'Complete 5 Pomodoros in one day without interruptions.' }
  ];

  for (const a of achievements) {
    await prisma.achievement.create({
      data: {
        ...a,
        userId: user.id,
        unlockedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 10), // unlocked 10 days ago
      }
    });
  }
  console.log(`Seeded achievements.`);

  // Seed generic AI recommendations
  const recommendations = [
    { content: 'Calculus III has high exam priority (credits: 4) and has received only 12% of study attention this week. Consider a 60-minute evening session.', category: 'REVISION' },
    { content: 'Your study productivity drops by 25% in CAFE environments compared to the LIBRARY. Schedule chemistry sessions at the library.', category: 'HABIT' },
    { content: 'Warning: You studied 4.5 hours past 10 PM over the last 3 days. Average sleep disruption is highly correlated with lower quiz scores.', category: 'BURNOUT_WARNING' }
  ];

  for (const r of recommendations) {
    await prisma.recommendation.create({
      data: {
        ...r,
        userId: user.id,
      }
    });
  }
  console.log(`Seeded initial recommendations.`);

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
