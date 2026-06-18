import { Router } from 'express';
import { DatabaseService } from '../services/databaseService.js';
import { UserAccountService } from '../services/userAccountService.js';
import { DiscordService } from '../services/discordService.js';

const router = Router();
const userAccountService = new UserAccountService();

/**
 * Endpoint called by the Discord Bot when a user types /link <token>
 */
router.post('/link', async (req, res) => {
  const { token, discordUserId, discordUsername } = req.body;

  if (!token || !discordUserId) {
    return res.status(400).json({ error: 'Token and discordUserId are required' });
  }

  try {
    // Find user with this token
    const users = await DatabaseService.query<any>(
      `SELECT id, pioneer_code FROM users WHERE discord_link_token = '${token.toUpperCase()}'`
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'Invalid or expired token' });
    }

    const user = users[0];
    const userId = user.id;

    // Link account
    await userAccountService.linkDiscordAccount(userId, discordUserId);

    // Assign roles
    const rolesAssigned: string[] = [];
    
    // 1. Assign Beta Pioneer if they have a pioneer code
    if (user.pioneer_code) {
      const success = await DiscordService.assignRole(discordUserId, 'Beta Pioneer');
      if (success) rolesAssigned.push('Beta Pioneer');
    }

    // 2. Assign Thomas Plus if they are Plus members (including the trial)
    const isPlus = await userAccountService.isPlusUser(userId);
    if (isPlus) {
      const success = await DiscordService.assignRole(discordUserId, 'Thomas Plus');
      if (success) rolesAssigned.push('Thomas Plus');
    }

    return res.json({
      success: true,
      message: `Successfully linked WhatsApp account to Discord user ${discordUsername}`,
      rolesAssigned
    });

  } catch (error) {
    console.error('Discord link error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
