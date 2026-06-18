import { Router } from 'express';
import type { Request, Response } from 'express';
import Stripe from 'stripe';
import { DatabaseService } from '../services/databaseService.js';
import type { User } from '../models/index.js';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-01-27-acacia' as any,
});

/**
 * GET /api/payments/create-checkout-session
 * Redirects to Stripe Checkout for subscription/fee payment.
 */
router.get('/create-checkout-session', async (req, res) => {
  const { userId, type, claimId } = req.query;

  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  try {
    // 1. Fetch user from DB
    const users = await DatabaseService.query<User>(`SELECT * FROM users WHERE id = '${userId}'`);
    const user = users[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 2. Ensure user has a stripe_customer_id
    if (!user.stripe_customer_id) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: { userId: user.id },
      });
      user.stripe_customer_id = customer.id;
      await DatabaseService.execute(`UPDATE users SET stripe_customer_id = '${customer.id}' WHERE id = '${user.id}'`);
    }

    let sessionOptions: Stripe.Checkout.SessionCreateParams = {
      customer: user.stripe_customer_id,
      success_url: `${process.env.DOMAIN}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.DOMAIN}/payment-cancel`,
      payment_method_types: ['card'],
      metadata: { userId: user.id },
    };

    if (type === 'subscription') {
      const priceId = process.env.STRIPE_PLUS_PRICE_ID;
      if (!priceId) {
        return res.status(500).json({ error: 'STRIPE_PLUS_PRICE_ID not configured' });
      }
      sessionOptions.mode = 'subscription';
      sessionOptions.line_items = [
        {
          price: priceId,
          quantity: 1,
        },
      ];
    } else if (type === 'success_fee' && claimId) {
      // Fetch claim details for one-off success fee
      const claims = await DatabaseService.query<any>(`SELECT * FROM claims WHERE id = '${claimId}'`);
      const claim = claims[0];
      if (!claim) {
        return res.status(404).json({ error: 'Claim not found' });
      }
      
      // Calculate 10% fee
      const amount = Math.round((claim.estimated_value || 0) * 0.1 * 100); // Amount in pence

      sessionOptions.mode = 'payment';
      sessionOptions.line_items = [
        {
          price_data: {
            currency: 'gbp',
            product_data: {
              name: 'Delay Repay Success Fee (10%)',
              description: `Fee for recovered compensation on booking ${claim.booking_id}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ];
      if (sessionOptions.metadata) {
        sessionOptions.metadata.claimId = claimId as string;
      }
    } else if (type === 'setup') {
      // Mode setup for future auto-charging (SetupIntent)
      sessionOptions.mode = 'setup';
    } else {
      return res.status(400).json({ error: 'Invalid type or missing parameters' });
    }

    const session = await stripe.checkout.sessions.create(sessionOptions);
    res.json({ url: session.url });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/payments/create-portal-session
 * Redirects to Stripe Customer Portal for subscription management.
 */
router.post('/create-portal-session', async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  try {
    const users = await DatabaseService.query<User>(`SELECT * FROM users WHERE id = '${userId}'`);
    const user = users[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.stripe_customer_id) {
      return res.status(400).json({ error: 'User has no Stripe customer ID' });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: `${process.env.DOMAIN}/dashboard`,
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error('Error creating portal session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/payments/webhook
 * Handles Stripe events.
 */
router.post('/webhook', async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent((req as any).rawBody || req.body, sig || '', webhookSecret || '');
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log(`Received Stripe event: ${event.type}`);

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        const status = subscription.status;
        
        await DatabaseService.execute(
          `UPDATE users SET subscription_status = '${status}', tier = 'Plus' WHERE stripe_customer_id = '${customerId}'`
        );
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        
        await DatabaseService.execute(
          `UPDATE users SET subscription_status = 'canceled', tier = 'Free' WHERE stripe_customer_id = '${customerId}'`
        );
        break;
      }
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        if ((invoice as any).subscription) {
          // This was a subscription payment
          const customerId = invoice.customer as string;
          await DatabaseService.execute(
            `UPDATE users SET subscription_status = 'active', tier = 'Plus' WHERE stripe_customer_id = '${customerId}'`
          );
        }
        break;
      }
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const { userId, claimId } = paymentIntent.metadata;
        
        if (claimId) {
          // Update claim as fee paid
          await DatabaseService.execute(
            `UPDATE claims SET fee_charged = 1 WHERE id = '${claimId}'`
          );
        }
        
        if (userId) {
          // If it was a setup or one-off payment, ensure we mark payment method as saved
          await DatabaseService.execute(
            `UPDATE users SET payment_method_saved = 1 WHERE id = '${userId}'`
          );
        }
        break;
      }
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const claimId = session.metadata?.claimId;
        
        if (session.mode === 'setup' && userId) {
          await DatabaseService.execute(
            `UPDATE users SET payment_method_saved = 1 WHERE id = '${userId}'`
          );
        }

        if (claimId) {
          await DatabaseService.execute(
            `UPDATE claims SET fee_charged = 1 WHERE id = '${claimId}'`
          );
        }
        break;
      }
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Error handling webhook event:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

export default router;
