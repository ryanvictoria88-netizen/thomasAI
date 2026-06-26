import { Router } from 'express';
import { JourneyPlanner } from '../services/nlp/journeyPlanner.js';

const router = Router();
const journeyPlanner = new JourneyPlanner();

// Simple in-memory session store
const sessions: Record<string, any[]> = {};

router.post('/', async (req, res) => {
  const { message, sessionId } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const id = sessionId || 'default-session';
  if (!sessions[id]) {
    sessions[id] = [];
  }

  try {
    const result = await journeyPlanner.planJourney(message, sessions[id]);
    
    // Update history
    sessions[id].push({ role: 'user', parts: [{ text: message }] });
    // Note: Gemini history format is usually an array of { role, parts: [{ text }] }
    // But since we want to store thestructured output too, maybe we just store the message.
    // Actually, to make follow-ups work, the model needs its own previous responses.
    
    // If the planner gave a message, add it to history as well
    if (result.message) {
      sessions[id].push({ role: 'model', parts: [{ text: result.message }] });
    }

    res.json({
      sessionId: id,
      ...result
    });
  } catch (error) {
    console.error('Chat API error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
