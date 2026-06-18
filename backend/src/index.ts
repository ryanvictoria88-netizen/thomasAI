import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseService } from './services/databaseService.js';
import chatRouter from './api/chat.js';
import whatsappRouter from './api/whatsapp.js';
import discordRouter from './api/discord.js';
import paymentsRouter from './api/payments.js';
import karmaRouter from './api/karma.js';
import b2bRouter from './api/b2b.js';
import adminRouter from './api/admin.js';
import accountingRouter from './api/accounting.js';
import userRouter from './api/user.js';
import supportRouter from './api/support.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
  if (err instanceof Error) {
    console.error(err.stack);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION:', reason);
});

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({
  verify: (req: any, res, buf) => {
    if (req.originalUrl.startsWith('/api/payments/webhook')) {
      req.rawBody = buf;
    }
  }
}));

app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/chat', chatRouter);
app.use('/whatsapp', whatsappRouter);
app.use('/discord', discordRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/karma', karmaRouter);
app.use('/api/b2b', b2bRouter);
app.use('/api/admin', adminRouter);
app.use('/api/accounting', accountingRouter);
app.use('/api/user', userRouter);
app.use('/api/support', supportRouter);
app.use('/admin', adminRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Thomas AI Backend' });
});

// Serve static files from the built frontend
const frontendDist = path.join(__dirname, '../../thomasAI/frontend/dist');
app.use(express.static(frontendDist));

// Catch-all route to serve index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Thomas AI Unified Server listening at http://0.0.0.0:${port}`);
});
