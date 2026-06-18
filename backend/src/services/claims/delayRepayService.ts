import { DarwinService } from '../rail/darwinService.js';
import type { TrainStatus } from '../rail/darwinService.js';
import { DatabaseService } from '../databaseService.js';
import { randomUUID } from 'node:crypto';
import { WhatsAppService } from '../whatsappService.js';
import { UserAccountService } from '../userAccountService.js';
import { KarmaService } from '../karmaService.js';

export interface TOCThreshold {

  thresholdMinutes: number;
}

const TOC_THRESHOLDS: Record<string, number> = {
  'Avanti West Coast': 15,
  'c2c': 15,
  'Chiltern Railways': 15,
  'CrossCountry': 30,
  'East Midlands Railway': 15,
  'Elizabeth Line': 15,
  'Gatwick Express': 15,
  'Grand Central': 60,
  'Great Northern': 15,
  'GWR': 15,
  'Greater Anglia': 15,
  'Heathrow Express': 15,
  'Hull Trains': 30,
  'Island Line': 15,
  'LNER': 15,
  'London Northwestern': 15,
  'London Overground': 30,
  'Lumo': 60,
  'Merseyrail': 30,
  'Northern Trains': 15,
  'ScotRail': 30,
  'South Western Railway': 15,
  'Southeastern': 15,
  'Southern': 15,
  'Thameslink': 15,
  'TransPennine Express': 15,
  'Transport for Wales': 15,
  'West Midlands Railway': 15,
};

export class DelayRepayService {
  private darwinService: DarwinService;
  private whatsappService: WhatsAppService;
  private karmaService: KarmaService;

  constructor() {
    this.darwinService = new DarwinService();
    this.whatsappService = new WhatsAppService();
    this.karmaService = new KarmaService();
  }

  /**
   * Checks a specific booking for delays.
   */
  async checkBookingForDelay(bookingId: string): Promise<void> {
    const bookings = await DatabaseService.query<any>(
      `SELECT b.*, u.email, u.tier, u.id as user_id FROM bookings b JOIN users u ON b.user_id = u.id WHERE b.id = '${bookingId}'`
    );
    if (bookings.length === 0) return;

    const booking = bookings[0];
    const tocName = booking.toc_name || 'GWR'; // Default or lookup
    const threshold = TOC_THRESHOLDS[tocName] || 15;

    // Resolve CRS for origin
    const crs = await this.darwinService.lookupCrs(booking.origin);
    if (!crs) return;

    const departures = await this.darwinService.getDepartures(crs);
    
    // Find the service that matches scheduled time and destination
    // Note: booking.departure_time is ISO string, TrainStatus.std is HH:MM
    const scheduledTime = new Date(booking.departure_time);
    const stdStr = `${scheduledTime.getUTCHours().toString().padStart(2, '0')}:${scheduledTime.getUTCMinutes().toString().padStart(2, '0')}`;

    const matchingService = departures.find(s => s.std === stdStr && s.destination.includes(booking.destination));

    if (matchingService) {
      const delayMinutes = this.calculateDelay(matchingService.std, matchingService.etd);
      
      if (matchingService.isCancelled || delayMinutes >= threshold) {
        await this.createClaim(booking, delayMinutes, matchingService.isCancelled);
      }
    }
  }

  private calculateDelay(std: string, etd: string): number {
    if (etd === 'On time') return 0;
    if (etd === 'Delayed' || etd === 'Cancelled') return 60; // Assume 60 for generic delayed/cancelled if no time

    const stdParts = std.split(':').map(Number);
    const etdParts = etd.split(':').map(Number);
    
    const stdH = stdParts[0] ?? 0;
    const stdM = stdParts[1] ?? 0;
    const etdH = etdParts[0];
    const etdM = etdParts[1];

    if (etdH === undefined || etdM === undefined || isNaN(etdH) || isNaN(etdM)) return 0;

    let diff = (etdH * 60 + etdM) - (stdH * 60 + stdM);
    if (diff < 0) diff += 1440; // Handle midnight wrap
    return diff;
  }

  private async createClaim(booking: any, delayMinutes: number, isCancelled: boolean): Promise<void> {
    // Check if claim already exists
    const existing = await DatabaseService.query(`SELECT id FROM claims WHERE booking_id = '${booking.id}'`);
    if (existing.length > 0) return;

    const id = randomUUID();
    
    // Tiered Logic
    const userAccountService = new UserAccountService();
    const isPlus = await userAccountService.isPlusUser(booking.user_id);
    const status = isPlus ? 'ELIGIBLE_FOR_CLAIM' : 'AWAITING_USER_APPROVAL';
    
    await DatabaseService.execute(
      `INSERT INTO claims (id, booking_id, status) VALUES ('${id}', '${booking.id}', '${status}')`
    );

    // Record Karma Activity
    await this.karmaService.recordActivity(booking.user_id, 'delay_detected', {
      toc: booking.toc_name || 'Train Operator'
    });
    
    if (isPlus) {
      console.log(`Created auto-submission claim for Plus user ${booking.user_id}: ${delayMinutes} mins delay`);
      const isLifetime = await userAccountService.isLifetimePioneer(booking.user_id);
      const feeMsg = isLifetime ? " (0% success fee for life! 🎖️)" : "";

      await this.whatsappService.sendMessage(
        booking.user_id, // Using user_id as phone for mock bridge
        `Good news! Your train from *${booking.origin}* to *${booking.destination}* was delayed by ${delayMinutes} mins. As a Thomas AI Plus member${feeMsg}, I've already started filing your Delay Repay claim automatically! 🚀`
      );
    } else {
      console.log(`Created approval-pending claim for Free user ${booking.user_id}: ${delayMinutes} mins delay`);
      await this.whatsappService.sendMessage(
        booking.user_id,
        `Hi! Your train from *${booking.origin}* to *${booking.destination}* was delayed by ${delayMinutes} mins. You're eligible for a refund! Would you like me to file the Delay Repay claim for you? (Note: A 10% success fee applies for free users). Reply *YES* to proceed.`
      );
    }
  }

  /**
   * Monitor recently scheduled journeys
   */
  async monitorBookings(): Promise<void> {
    // Look for bookings scheduled to depart in the last 2 hours and next 30 mins
    // that don't have a claim yet
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
    const thirtyMinsAhead = new Date(now.getTime() + 30 * 60 * 1000).toISOString();

    const bookings = await DatabaseService.query<any>(
      `SELECT id, departure_time FROM bookings 
       WHERE departure_time BETWEEN '${twoHoursAgo}' AND '${thirtyMinsAhead}'
       AND id NOT IN (SELECT booking_id FROM claims)`
    );
    console.log(`Found ${bookings.length} potential bookings for delay check in window ${twoHoursAgo} to ${thirtyMinsAhead}`);

    for (const b of bookings) {
      try {
        await this.checkBookingForDelay(b.id);
      } catch (err) {
        console.error(`Error checking booking ${b.id}:`, err);
      }
    }
  }
}
