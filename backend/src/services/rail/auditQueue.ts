import type { HistoricalDelay } from '../../models/index.js';
import { DarwinService } from './darwinService.js';

interface AuditTask {
  id: string;
  homeStation: string;
  workStation: string;
  userId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  results?: HistoricalDelay[];
  error?: string;
}

export class AuditQueue {
  private queue: AuditTask[] = [];
  private processing = false;
  private darwinService: DarwinService;

  constructor() {
    this.darwinService = new DarwinService();
  }

  async addAudit(userId: string, homeStation: string, workStation: string): Promise<string> {
    const id = Math.random().toString(36).substring(7);
    this.queue.push({
      id,
      userId,
      homeStation,
      workStation,
      status: 'pending'
    });
    
    // Trigger processing (don't await)
    this.processQueue();
    
    return id;
  }

  private async processQueue() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    
    while (this.queue.some(t => t.status === 'pending')) {
      const task = this.queue.find(t => t.status === 'pending');
      if (!task) break;

      task.status = 'processing';
      try {
        console.log(`Processing audit for user ${task.userId}: ${task.homeStation} <-> ${task.workStation}`);
        const delays = await this.darwinService.getHistoricalDelays(task.homeStation, task.workStation);
        task.results = delays;
        task.status = 'completed';
      } catch (error: any) {
        task.status = 'failed';
        task.error = error.message;
      }

      // Wait 2 seconds between tasks to respect API rate limits
      if (this.queue.some(t => t.status === 'pending')) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    this.processing = false;
  }

  getTaskStatus(id: string): AuditTask | undefined {
    return this.queue.find(t => t.id === id);
  }
}

export const auditQueue = new AuditQueue();
