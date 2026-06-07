import express from 'express';
import cors from 'cors';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);
const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

app.post('/api/waitlist', async (req, res) => {
  const { email } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  try {
    // Escape single quotes in email for safety
    const safeEmail = email.replace(/'/g, "''");
    
    // Check if already exists
    const checkResult = await execPromise(`team-db "SELECT id FROM waitlist WHERE email = '${safeEmail}'"`);
    const results = JSON.parse(checkResult.stdout);
    
    if (results && results.length > 0) {
      return res.status(409).json({ error: "You're already on the waitlist!" });
    }

    // Insert into waitlist
    await execPromise(`team-db "INSERT INTO waitlist (email) VALUES ('${safeEmail}')"`);
    
    res.status(201).json({ message: 'Success' });
  } catch (error) {
    console.error('Waitlist error:', error);
    res.status(500).json({ error: 'Database error. Please try again later.' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Waitlist backend listening at http://0.0.0.0:${port}`);
});
