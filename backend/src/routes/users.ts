import { Router, type Request, type Response } from 'express';
import { User } from '../models/User.js';

const router = Router();

// GET /api/v1/users - List users with ?source filter
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const source = req.query.source as string | undefined;

    let filter: Record<string, unknown> = {};
    if (source === 'demo') {
      filter = { seed: true };
    } else if (source === 'real') {
      filter = { seed: false };
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST /api/v1/users - Create user
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone, name, email, role } = req.body;

    if (!phone || !name || !email) {
      res.status(400).json({ error: 'phone, name, and email are required' });
      return;
    }

    const user = new User({
      phone,
      name,
      email,
      role: role || 'driver',
      seed: false,
    });

    await user.save();
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

export default router;
