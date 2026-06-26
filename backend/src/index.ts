import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseService } from './services/databaseService.js';
import chatRouter from './api/chat.js';
import whatsappRouter from './api/whatsapp.js';
import waitlistRouter from './api/waitlist.js';
import { ClaimMonitor } from './services/claims/claimMonitor.js';
import { ClaimSubmissionWorker } from './services/claims/submitter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION:', reason, promise);
});

const app = express();
const port = Number(process.env.PORT) || 3000;

// Initialize Database
await DatabaseService.init().catch(err => {
  console.error('Database Init Failed:', err);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/chat', chatRouter);
app.use('/whatsapp', whatsappRouter);
app.use('/api/waitlist', waitlistRouter);

// Serve static files from the frontend/dist directory
const frontendPath = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendPath));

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

// For any other request, serve index.html (client-side routing)
app.use((req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Thomas AI Backend listening at http://0.0.0.0:${port}`);
});
