import { Router } from 'express';
import { DatabaseService } from '../services/databaseService.js';

const router = Router();

router.post('/', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    // Check if email already exists in waitlist
    const existing = await DatabaseService.query('SELECT id FROM waitlist WHERE email = ?', [email]);
    
    if (existing.length > 0) {
      return res.status(409).json({ error: 'You are already on the waitlist!' });
    }

    await DatabaseService.execute('INSERT INTO waitlist (email) VALUES (?)', [email]);
    
    res.status(201).json({ message: 'Success! You have been added to the waitlist.' });
  } catch (error) {
    console.error('Waitlist API Error:', error);
    res.status(500).json({ error: 'Failed to join waitlist. Please try again later.' });
  }
});

export default router;
