import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../models/database';
import { hashPassword, comparePassword, generateTokens, verifyRefreshToken, authenticate } from '../middleware/auth';

const router = Router();

router.post('/register',
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('fullName').notEmpty().trim(),
  async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { res.status(400).json({ errors: errors.array() }); return; }
    const { email, password, fullName } = req.body;
    try {
      const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows.length > 0) { res.status(409).json({ error: 'Email already registered' }); return; }
      const hash   = await hashPassword(password);
      const result = await query(
        `INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id, email, full_name, role, created_at`,
        [email, hash, fullName]
      );
      const user   = result.rows[0];
      const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });
      await query(`INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')`, [user.id, tokens.refreshToken]);
      res.status(201).json({ user, ...tokens });
    } catch { res.status(500).json({ error: 'Registration failed' }); }
  }
);

router.post('/login',
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { res.status(400).json({ errors: errors.array() }); return; }
    const { email, password } = req.body;
    try {
      const result = await query('SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1', [email]);
      if (result.rows.length === 0) { res.status(401).json({ error: 'Invalid credentials' }); return; }
      const user  = result.rows[0];
      const valid = await comparePassword(password, user.password_hash);
      if (!valid) { res.status(401).json({ error: 'Invalid credentials' }); return; }
      const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });
      await query(`INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')`, [user.id, tokens.refreshToken]);
      const { password_hash, ...userWithoutPass } = user;
      res.json({ user: userWithoutPass, ...tokens });
    } catch { res.status(500).json({ error: 'Login failed' }); }
  }
);

router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (!refreshToken) { res.status(400).json({ error: 'Refresh token required' }); return; }
  try {
    const payload = verifyRefreshToken(refreshToken);
    const stored  = await query('SELECT id FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()', [refreshToken]);
    if (stored.rows.length === 0) { res.status(401).json({ error: 'Invalid refresh token' }); return; }
    await query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    const tokens = generateTokens(payload);
    await query(`INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')`, [payload.userId, tokens.refreshToken]);
    res.json(tokens);
  } catch { res.status(401).json({ error: 'Invalid refresh token' }); }
});

router.get('/me', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await query('SELECT id, email, full_name, role, created_at FROM users WHERE id = $1', [req.user!.userId]);
    if (result.rows.length === 0) { res.status(404).json({ error: 'User not found' }); return; }
    res.json(result.rows[0]);
  } catch { res.status(500).json({ error: 'Failed to fetch user' }); }
});

export default router;