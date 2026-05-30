import { Router, type Request, type Response } from 'express';
import { Subscription } from '../models/Subscription.js';

const router = Router();

// GET /api/v1/subscriptions - List subscriptions with ?source filter
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const source = req.query.source as string | undefined;

    let filter: Record<string, unknown> = {};
    if (source === 'demo') {
      filter = { seed: true };
    } else if (source === 'real') {
      filter = { seed: false };
    }

    const subscriptions = await Subscription.find(filter).sort({ createdAt: -1 });
    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

export default router;
