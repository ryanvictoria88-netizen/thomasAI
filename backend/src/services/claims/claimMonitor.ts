import { DelayRepayService } from './delayRepayService.js';

export class ClaimMonitor {
  private delayRepayService: DelayRepayService;
  private intervalId: NodeJS.Timeout | null = null;
  private intervalMs: number;

  constructor(intervalMs: number = 60 * 60 * 1000) { // Default to hourly
    this.delayRepayService = new DelayRepayService();
    this.intervalMs = intervalMs;
  }

  start() {
    if (this.intervalId) return;
    
    console.log('ClaimMonitor started.');
    // Run immediately on start
    this.delayRepayService.monitorBookings().catch(console.error);

    this.intervalId = setInterval(async () => {
      console.log('ClaimMonitor: Checking for delays...');
      try {
        await this.delayRepayService.monitorBookings();
      } catch (error) {
        console.error('ClaimMonitor error:', error);
      }
    }, this.intervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('ClaimMonitor stopped.');
    }
  }
}
