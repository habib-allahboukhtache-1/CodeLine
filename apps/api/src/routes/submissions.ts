import { Router } from 'express';
import { createScopedClient, supabase } from '../supabase';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { problem_id, language, source_code } = req.body;
    const user_id = req.user!.userId;

    if (!problem_id || !language || !source_code) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Create a Supabase client scoped to the requesting user's session
    const userClient = createScopedClient(req.authHeader!);

    // Insert to Supabase directly. 
    // RLS policy: "Users can insert own submissions"
    const { data: submission, error } = await userClient.from('submissions').insert({
      user_id,
      problem_id,
      language,
      source_code,
      status: 'QUEUED',
    }).select().single();

    if (error) {
      console.error('Insert submission error:', error);
      return res.status(500).json({ error: 'Failed to create submission' });
    }

    res.status(201).json({ message: 'Submission queued successfully', submission });
  } catch (err) {
    console.error('Submission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const userClient = createScopedClient(req.authHeader!);

    const { data: submission, error } = await userClient
      .from('submissions')
      .select('*, submission_results(*)')
      .eq('id', req.params.id)
      .single();

    if (error || !submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    res.json({ submission });
  } catch (err) {
    console.error('Fetch submission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
