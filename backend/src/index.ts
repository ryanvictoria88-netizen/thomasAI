import express from 'express';
import { DatabaseService } from './services/databaseService.js';
import chatRouter from './api/chat.js';
import whatsappRouter from './api/whatsapp.js';
import { ClaimMonitor } from './services/claims/claimMonitor.js';
import { ClaimSubmissionWorker } from './services/claims/submitter.js';

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION:', reason);
});

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/chat', chatRouter);
app.use('/whatsapp', whatsappRouter);

// Start Delay Repay Monitor
const claimMonitor = new ClaimMonitor();
claimMonitor.start();

// Start Delay Repay Submitter
const claimSubmitter = new ClaimSubmissionWorker();
claimSubmitter.start();

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Thomas AI Backend' });
});

app.get('/tasks', async (req, res) => {
  try {
    const tasks = await DatabaseService.query('SELECT * FROM tasks');
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks from team-db' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Thomas AI Backend listening at http://0.0.0.0:${port}`);
});
