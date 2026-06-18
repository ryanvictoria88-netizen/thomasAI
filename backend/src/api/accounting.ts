import { Router } from 'express';
import { AccountingService } from '../services/accountingService.js';
import { DatabaseService } from '../services/databaseService.js';

const router = Router();
const accountingService = new AccountingService();

/**
 * GET /api/accounting/auth/:platform
 * Redirects to the platform's OAuth consent screen.
 */
router.get('/auth/:platform', async (req, res) => {
  const { platform } = req.params;
  const { userId } = req.query;

  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  if (platform !== 'Xero' && platform !== 'QuickBooks') {
    return res.status(400).json({ error: 'Invalid platform' });
  }

  const url = accountingService.getAuthUrl(platform, userId as string);
  res.redirect(url);
});

/**
 * GET /api/accounting/login/:platform
 * Initiates OIDC login flow.
 */
router.get('/login/:platform', async (req, res) => {
  const { platform } = req.params;
  if (platform !== 'QuickBooks') {
    return res.status(400).json({ error: 'Login only supported for QuickBooks' });
  }
  const url = accountingService.getAuthUrl('QuickBooks', '');
  res.redirect(url);
});

/**
 * GET /api/accounting/callback
 * Handles OAuth callback.
 */
router.get('/callback', async (req, res) => {
  const { code, state } = req.query;

  if (!code || !state) {
    return res.status(400).json({ error: 'code and state are required' });
  }

  try {
    const result = await accountingService.handleCallback(code as string, state as string);
    
    if (result.type === 'LOGIN') {
      // In a real app, we would create a session/JWT here
      // For this implementation, we redirect to the dashboard with the userId
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard?userId=${result.userId}`);
    } else {
      res.send('<h1>Authentication successful!</h1><p>You can close this window now.</p>');
    }
  } catch (error) {
    console.error('Accounting callback error:', error);
    res.status(500).send('Authentication failed');
  }
});

/**
 * GET /api/accounting/status/:userId
 */
router.get('/status/:userId', async (req, res) => {
  const { userId } = req.params;
  const connections = await DatabaseService.query(
    `SELECT platform, created_at, updated_at FROM accounting_connections WHERE user_id = '${userId}'`
  );
  res.json(connections);
});

/**
 * POST /api/accounting/disconnect
 */
router.post('/disconnect', async (req, res) => {
  const { userId, platform } = req.body;

  if (!userId || !platform) {
    return res.status(400).json({ error: 'userId and platform are required' });
  }

  try {
    await accountingService.disconnect(userId, platform);
    res.json({ status: 'ok', message: `Disconnected from ${platform}` });
  } catch (error) {
    console.error('Accounting disconnect error:', error);
    res.status(500).json({ error: 'Failed to disconnect' });
  }
});

/**
 * POST /api/accounting/webhook/:platform
 * Placeholder for accounting platform webhooks (e.g. app disconnect).
 */
router.post('/webhook/:platform', async (req, res) => {
  const { platform } = req.params;
  console.log(`Received ${platform} webhook:`, JSON.stringify(req.body));
  res.status(200).send();
});

export default router;
