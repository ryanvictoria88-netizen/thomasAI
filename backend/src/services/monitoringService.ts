import { DarwinService } from './rail/darwinService.js';
import { HSPClient } from './rail/hspClient.js';
import { TicketingService } from './rail/ticketingService.js';
import { DatabaseService } from './databaseService.js';
import Stripe from 'stripe';

export interface HealthStatus {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  latencyMs: number;
  lastChecked: string;
  error?: string | null;
  isMock?: boolean;
}

export interface SystemHealth {
  overall: 'UP' | 'DOWN' | 'DEGRADED';
  dependencies: {
    database: HealthStatus;
    darwin: HealthStatus;
    hsp: HealthStatus;
    trainsplit: HealthStatus;
    stripe: HealthStatus;
  };
}

export class MonitoringService {
  private darwinService: DarwinService;
  private hspClient: HSPClient;
  private ticketingService: TicketingService;
  private stripe: Stripe;

  constructor() {
    this.darwinService = new DarwinService();
    this.hspClient = new HSPClient();
    this.ticketingService = new TicketingService();
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2025-01-27-acacia' as any,
    });
  }

  async checkHealth(): Promise<SystemHealth> {
    const [db, darwin, hsp, trainsplit, stripe] = await Promise.all([
      this.checkDatabase(),
      this.checkDarwin(),
      this.checkHSP(),
      this.checkTrainSplit(),
      this.checkStripe(),
    ]);

    const dependencies = {
      database: db,
      darwin: darwin,
      hsp: hsp,
      trainsplit: trainsplit,
      stripe: stripe,
    };

    let overall: 'UP' | 'DOWN' | 'DEGRADED' = 'UP';
    const statuses = Object.values(dependencies).map(d => d.status);
    
    if (statuses.includes('DOWN')) {
      overall = 'DOWN';
    } else if (statuses.includes('DEGRADED')) {
      overall = 'DEGRADED';
    }

    return {
      overall,
      dependencies,
    };
  }

  private async checkDatabase(): Promise<HealthStatus> {
    const start = Date.now();
    try {
      await DatabaseService.query('SELECT 1');
      return { status: 'UP', latencyMs: Date.now() - start, lastChecked: new Date().toISOString() };
    } catch (e) {
      return { status: 'DOWN', latencyMs: Date.now() - start, lastChecked: new Date().toISOString(), error: (e as Error).message };
    }
  }

  private async checkDarwin(): Promise<HealthStatus> {
    const start = Date.now();
    const isMock = !process.env.DARWIN_TOKEN;
    try {
      // Use LBG as a stable check station
      await this.darwinService.getDepartures('LBG');
      return { 
        status: isMock ? 'DEGRADED' : 'UP', 
        latencyMs: Date.now() - start, 
        lastChecked: new Date().toISOString(),
        isMock,
        error: isMock ? 'DARWIN_TOKEN missing, using mock data' : null
      };
    } catch (e) {
      return { status: 'DOWN', latencyMs: Date.now() - start, lastChecked: new Date().toISOString(), error: (e as Error).message };
    }
  }

  private async checkHSP(): Promise<HealthStatus> {
    const start = Date.now();
    const hasCreds = !!(process.env.HSP_USER && process.env.HSP_PASSWORD);
    if (!hasCreds) {
       return { status: 'DEGRADED', latencyMs: 0, lastChecked: new Date().toISOString(), error: 'HSP credentials missing' };
    }
    try {
      await this.hspClient.getServiceMetrics('LBG', 'BTN', '2026-06-01', '2026-06-02');
      return { status: 'UP', latencyMs: Date.now() - start, lastChecked: new Date().toISOString() };
    } catch (e) {
      return { status: 'DOWN', latencyMs: Date.now() - start, lastChecked: new Date().toISOString(), error: (e as Error).message };
    }
  }

  private async checkTrainSplit(): Promise<HealthStatus> {
    const start = Date.now();
    const isMock = !process.env.TRAINSPLIT_API_KEY;
    try {
      await this.ticketingService.searchFares({
        fromStation: 'London Bridge',
        toStation: 'Brighton',
        outboundDateTime: new Date().toISOString(),
        isArriveBy: false,
        passengers: 1
      });
      return { 
        status: isMock ? 'DEGRADED' : 'UP', 
        latencyMs: Date.now() - start, 
        lastChecked: new Date().toISOString(),
        isMock,
        error: isMock ? 'TRAINSPLIT_API_KEY missing, using mock data' : null
      };
    } catch (e) {
      return { status: 'DOWN', latencyMs: Date.now() - start, lastChecked: new Date().toISOString(), error: (e as Error).message };
    }
  }

  private async checkStripe(): Promise<HealthStatus> {
    const start = Date.now();
    if (!process.env.STRIPE_SECRET_KEY) {
       return { status: 'DEGRADED', latencyMs: 0, lastChecked: new Date().toISOString(), error: 'STRIPE_SECRET_KEY missing' };
    }
    try {
      await this.stripe.balance.retrieve();
      return { status: 'UP', latencyMs: Date.now() - start, lastChecked: new Date().toISOString() };
    } catch (e) {
      return { status: 'DOWN', latencyMs: Date.now() - start, lastChecked: new Date().toISOString(), error: (e as Error).message };
    }
  }
}
