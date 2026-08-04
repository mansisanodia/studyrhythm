import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';

export const getExams = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const exams = await prisma.exam.findMany({
      where: { userId: req.user.id },
      include: { subject: true },
      orderBy: { date: 'desc' },
    });
    return res.json(exams);
  } catch (error) {
    console.error('Fetch Exams Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve exams list' });
  }
};

export const createExam = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { title, type, date, maxMarks, obtainedMarks, difficulty, confidence, prepHours, subjectId } = req.body;

  if (!title || !type || !date || !maxMarks || !subjectId) {
    return res.status(400).json({ error: 'Title, Type, Date, Maximum Marks, and Subject ID are required' });
  }

  try {
    const exam = await prisma.exam.create({
      data: {
        userId: req.user.id,
        subjectId,
        title,
        type, // EXAM, QUIZ, ASSIGNMENT, MIDTERM, FINAL
        date: new Date(date),
        maxMarks: parseFloat(maxMarks),
        obtainedMarks: obtainedMarks !== undefined && obtainedMarks !== null && obtainedMarks !== '' ? parseFloat(obtainedMarks) : null,
        difficulty: difficulty || 'MEDIUM',
        confidence: confidence ? parseInt(confidence) : 3,
        prepHours: prepHours ? parseFloat(prepHours) : 0,
      },
      include: { subject: true }
    });
    return res.status(201).json(exam);
  } catch (error) {
    console.error('Create Exam Error:', error);
    return res.status(500).json({ error: 'Failed to log exam' });
  }
};

export const updateExam = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  const { title, type, date, maxMarks, obtainedMarks, difficulty, confidence, prepHours, subjectId } = req.body;

  try {
    const existingExam = await prisma.exam.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingExam) {
      return res.status(404).json({ error: 'Exam entry not found or access denied' });
    }

    const updatedExam = await prisma.exam.update({
      where: { id },
      data: {
        title,
        type,
        date: date ? new Date(date) : undefined,
        maxMarks: maxMarks ? parseFloat(maxMarks) : undefined,
        obtainedMarks: obtainedMarks !== undefined && obtainedMarks !== null && obtainedMarks !== '' ? parseFloat(obtainedMarks) : null,
        difficulty,
        confidence: confidence ? parseInt(confidence) : undefined,
        prepHours: prepHours ? parseFloat(prepHours) : undefined,
        subjectId,
      },
      include: { subject: true }
    });
    return res.json(updatedExam);
  } catch (error) {
    console.error('Update Exam Error:', error);
    return res.status(500).json({ error: 'Failed to update exam' });
  }
};

export const deleteExam = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;

  try {
    const exam = await prisma.exam.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!exam) {
      return res.status(404).json({ error: 'Exam entry not found' });
    }

    await prisma.exam.delete({ where: { id } });
    return res.json({ message: 'Exam deleted successfully' });
  } catch (error) {
    console.error('Delete Exam Error:', error);
    return res.status(500).json({ error: 'Failed to delete exam entry' });
  }
};
