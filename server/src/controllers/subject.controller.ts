import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';

export const getSubjects = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const subjects = await prisma.subject.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(subjects);
  } catch (error) {
    console.error('Fetch Subjects Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve subjects' });
  }
};

export const createSubject = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { name, code, semester, credits, teacher, examDate, priority, targetGrade, color } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Subject name is required' });
  }

  try {
    const subject = await prisma.subject.create({
      data: {
        name,
        code,
        semester,
        credits: credits ? parseInt(credits) : 3,
        teacher,
        examDate: examDate ? new Date(examDate) : null,
        priority: priority || 'MEDIUM',
        targetGrade,
        color: color || '#4F46E5',
        userId: req.user.id,
      },
    });
    return res.status(201).json(subject);
  } catch (error) {
    console.error('Create Subject Error:', error);
    return res.status(500).json({ error: 'Failed to create subject' });
  }
};

export const updateSubject = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  const { name, code, semester, credits, teacher, examDate, priority, targetGrade, color } = req.body;

  try {
    const existingSubject = await prisma.subject.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingSubject) {
      return res.status(404).json({ error: 'Subject not found or access denied' });
    }

    const updatedSubject = await prisma.subject.update({
      where: { id },
      data: {
        name,
        code,
        semester,
        credits: credits ? parseInt(credits) : undefined,
        teacher,
        examDate: examDate ? new Date(examDate) : null,
        priority,
        targetGrade,
        color,
      },
    });
    return res.json(updatedSubject);
  } catch (error) {
    console.error('Update Subject Error:', error);
    return res.status(500).json({ error: 'Failed to update subject' });
  }
};

export const deleteSubject = async (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;

  try {
    const existingSubject = await prisma.subject.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existingSubject) {
      return res.status(404).json({ error: 'Subject not found or access denied' });
    }

    await prisma.subject.delete({ where: { id } });
    return res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    console.error('Delete Subject Error:', error);
    return res.status(500).json({ error: 'Failed to delete subject' });
  }
};
