import { Router } from 'express';
import { supabase, createScopedClient, createServiceClient } from '../supabase';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Simple in-memory brute-force guard for auth endpoints.
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 10;

function authRateLimit(req: any, res: any, next: any) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  for (const [key, entry] of authAttempts) {
    if (now > entry.resetAt) authAttempts.delete(key);
  }
  const entry = authAttempts.get(ip);
  if (!entry) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return next();
  }
  entry.count += 1;
  if (entry.count > AUTH_MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many attempts, try again in a minute' });
  }
  next();
}

router.post('/register', authRateLimit, async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Register user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    if (!authData.user) {
      return res.status(500).json({ error: 'Failed to create user' });
    }

    // Profiles are created automatically, but since the trigger might not pass username,
    // we should insert the profile manually if the user is successfully created.
    // Wait, the webhook trigger expects `profiles` to be inserted.
    // If we just insert `profiles`, the RLS allows users to insert their own profile.
    
    // We can't insert the profile using the anon key until the user is signed in.
    // Since signUp signs them in automatically if email confirmations are disabled, we could use their session.
    // But it's safer to use the service role key to provision the profile initially.
    // Wait, no, RLS allows `INSERT WITH CHECK (auth.uid() = id)`. So if we use their session, we can do it!
    // But since signUp just returned the session:
    const session = authData.session;
    const token = session?.access_token || '';

    // Create the profile row for the new user. With an active session RLS
    // allows it; when email confirmation is enabled there is no session yet,
    // so fall back to the service role.
    const profilePayload = { id: authData.user.id, username, role: 'USER' as const };
    let profileError: { message: string } | null = null;

    if (session) {
      const { error } = await createScopedClient(`Bearer ${token}`)
        .from('profiles')
        .insert(profilePayload);
      profileError = error;
    } else {
      try {
        const { error } = await createServiceClient()
          .from('profiles')
          .insert(profilePayload);
        profileError = error;
      } catch {
        return res.status(500).json({
          error: 'Account created, but profile provisioning needs SUPABASE_SERVICE_ROLE_KEY when email confirmation is enabled',
        });
      }
    }

    if (profileError) {
      console.error('Failed to create profile:', profileError);
      return res.status(500).json({ error: 'Account created but profile setup failed; please contact support' });
    }

    res.status(201).json({ 
      token, 
      user: { id: authData.user.id, username, email } 
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', authRateLimit, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.session) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const userClient = createScopedClient(`Bearer ${data.session.access_token}`);
    const { data: profile } = await userClient.from('profiles').select('*').eq('id', data.user.id).single();

    res.json({ 
      token: data.session.access_token, 
      user: { 
        id: data.user.id, 
        username: profile?.username || '', 
        email: data.user.email, 
        role: profile?.role || 'USER' 
      } 
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const userClient = createScopedClient(req.authHeader!);
    
    const { data: profile, error } = await userClient
      .from('profiles')
      .select('id, username, role, created_at')
      .eq('id', req.user!.userId)
      .single();

    if (error || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    res.json({ user: { ...profile, email: req.user!.email } });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
