import { Router } from 'express';
import { prisma } from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { submissionQueue } from '../queue';

const router = Router();

router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { problem_id, language, source_code } = req.body;
    const user_id = req.user!.userId;

    if (!problem_id || !language || !source_code) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Save to database
    const submission = await prisma.submission.create({
      data: {
        user_id,
        problem_id,
        language,
        source_code,
        status: 'QUEUED',
      }
    });

    // Enqueue job for worker
    await submissionQueue.add('evaluate', {
      submissionId: submission.id,
      problemId: problem_id,
      language,
      sourceCode: source_code,
    });

    res.status(201).json({ message: 'Submission queued successfully', submission });
  } catch (err) {
    console.error('Submission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const submission = await prisma.submission.findUnique({
      where: { id: req.params.id },
      include: {
        results: true
      }
    });

    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    res.json({ submission });
  } catch (err) {
    console.error('Fetch submission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
