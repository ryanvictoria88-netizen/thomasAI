import { Router } from 'express';
import { DatabaseService } from '../services/databaseService.js';

const router = Router();

/**
 * GET /api/user/preferences/:userId
 */
router.get('/preferences/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const results = await DatabaseService.query<any>(
      `SELECT preferences FROM users WHERE id = '${userId}'`
    );
    const prefs = JSON.parse(results[0]?.preferences || '{}');
    res.json(prefs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

/**
 * POST /api/user/preferences/:userId
 */
router.post('/preferences/:userId', async (req, res) => {
  const { userId } = req.params;
  const newPrefs = req.body;

  try {
    const results = await DatabaseService.query<any>(
      `SELECT preferences FROM users WHERE id = '${userId}'`
    );
    const currentPrefs = JSON.parse(results[0]?.preferences || '{}');
    const updatedPrefs = JSON.stringify({ ...currentPrefs, ...newPrefs });

    await DatabaseService.execute(
      `UPDATE users SET preferences = '${updatedPrefs.replace(/'/g, "''")}' WHERE id = '${userId}'`
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

export default router;
