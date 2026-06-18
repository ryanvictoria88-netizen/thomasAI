import { Router } from 'express';
import { SupportService } from '../services/supportService.js';
import { DatabaseService } from '../services/databaseService.js';
import { randomUUID } from 'node:crypto';

const router = Router();
const supportService = new SupportService();

// Simple in-memory session store for support chat history
const supportSessions: Record<string, any[]> = {};

router.post('/', async (req, res) => {
  const { message, sessionId, userId } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const id = sessionId || 'default-support-session';
  if (!supportSessions[id]) {
    supportSessions[id] = [];
  }

  try {
    const result = await supportService.getSupportResponse(message, supportSessions[id]);

    // Update history
    supportSessions[id].push({ role: 'user', parts: [{ text: message }] });
    supportSessions[id].push({ role: 'model', parts: [{ text: result.answer }] });

    // Handle handover
    if (result.handover_required) {
      console.log(`[HANDOVER] User ${userId || 'Guest'} requested human support in session ${id}`);
      
      // Persist the handover request in the database if a userId is provided
      if (userId) {
        await DatabaseService.execute(
          `INSERT INTO support_tickets (id, user_id, session_id, status, last_message)
           VALUES ('${randomUUID()}', '${userId}', '${id}', 'OPEN', '${message.replace(/'/g, "''")}')
           ON CONFLICT(session_id) DO UPDATE SET
           status = 'OPEN',
           last_message = EXCLUDED.last_message,
           updated_at = CURRENT_TIMESTAMP`
        );
      }
    }

    res.json({
      sessionId: id,
      ...result
    });
  } catch (error) {
    console.error('Support API error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
