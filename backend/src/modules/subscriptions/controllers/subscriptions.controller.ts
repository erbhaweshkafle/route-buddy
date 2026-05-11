import type { Request, Response } from 'express';
import { subscriptionService } from '../services/subscriptions.service.js';
import { toPublicUser } from '../../users/mappers/user.mapper.js';
import { UpgradeSubscriptionDto } from '../dto/subscription.dto.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const subscriptionsController = {
  async listPlans(_req: Request, res: Response) {
    return ok(res, { plans: subscriptionService.listPlans() }, 'Plans');
  },

  async upgrade(req: AuthedRequest, res: Response) {
    const input = UpgradeSubscriptionDto.parse(req.body);
    const options: Parameters<typeof subscriptionService.upgradeToPremium>[1] = {};
    if (input.paymentMethodId) options.paymentMethodId = input.paymentMethodId;
    const { user, clientActionRequired } = await subscriptionService.upgradeToPremium(
      req.auth!.userId,
      options
    );
    return ok(
      res,
      { user: toPublicUser(user), clientActionRequired },
      'Subscription upgraded'
    );
  },

  async startTrial(req: AuthedRequest, res: Response) {
    const user = await subscriptionService.startTrial(req.auth!.userId);
    return ok(res, { user: toPublicUser(user) }, 'Trial started');
  },

  async webhook(req: Request, res: Response) {
    // Requires raw body (see app.ts). Buffer guaranteed by express.raw.
    const signature = req.header('stripe-signature');
    const result = await subscriptionService.handleWebhook(
      req.body as Buffer,
      signature
    );
    return ok(res, result, 'Webhook processed');
  },
};
