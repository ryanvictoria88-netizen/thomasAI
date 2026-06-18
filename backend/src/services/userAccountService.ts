import { DatabaseService } from './databaseService.js';
import type { User } from '../models/index.js';
import crypto from 'crypto';
import { KarmaService } from './karmaService.js';
import { AccountingService } from './accountingService.js';

export class UserAccountService {
  private karmaService: KarmaService;
  private accountingService: AccountingService;

  constructor() {
    this.karmaService = new KarmaService();
    this.accountingService = new AccountingService();
  }
  async createUser(user: User): Promise<void> {
    const referralCode = this.generateReferralCode();
    const preferences = user.preferences ? `'${user.preferences.replace(/'/g, "''")}'` : 'NULL';
    const referredBy = user.referred_by ? `'${user.referred_by.replace(/'/g, "''")}'` : 'NULL';
    const pioneerCode = user.pioneer_code ? `'${user.pioneer_code.replace(/'/g, "''")}'` : 'NULL';

    await DatabaseService.execute(
      `INSERT INTO users (id, name, email, preferences, referral_code, referred_by, pioneer_code)
       VALUES ('${user.id}', '${user.name.replace(/'/g, "''")}', '${user.email.replace(/'/g, "''")}', ${preferences}, '${referralCode}', ${referredBy}, ${pioneerCode})`
    );

    if (user.pioneer_code) {
      try {
        await this.setPioneerCode(user.id, user.pioneer_code);
      } catch (e) {
        console.warn(`Failed to apply pioneer code during user creation: ${e}`);
      }
    }

    if (user.referred_by) {
      await this.handleReferral(user.referred_by, user.id);
    }
  }

  private generateReferralCode(): string {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  private async handleReferral(referrerCode: string, newUserId: string): Promise<void> {
    // Find referrer by their referral code
    const referrers = await DatabaseService.query<User>(
      `SELECT id FROM users WHERE referral_code = '${referrerCode}'`
    );
    const referrer = referrers[0];
    if (referrer) {
      const referrerId = referrer.id;
      // Grant 1 month Plus to both
      await this.grantPlusStatus(referrerId, 1);
      await this.grantPlusStatus(newUserId, 1);
    }
  }

  async grantPlusStatus(userId: string, months: number): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) return;

    let currentExpiry = user.plus_expiry ? new Date(user.plus_expiry) : new Date();
    if (currentExpiry < new Date()) {
      currentExpiry = new Date();
    }
    currentExpiry.setMonth(currentExpiry.getMonth() + months);
    const newExpiry = currentExpiry.toISOString();

    await DatabaseService.execute(
      `UPDATE users SET plus_expiry = '${newExpiry}', tier = 'Plus' WHERE id = '${userId}'`
    );
  }

  async getUser(id: string): Promise<User | null> {
    const results = await DatabaseService.query<User>(`SELECT * FROM users WHERE id = '${id}'`);
    return results[0] || null;
  }

  async addRailcard(userId: string, type: string, expiryDate: string): Promise<void> {
    const id = crypto.randomUUID();
    await DatabaseService.execute(
      `INSERT INTO railcards (id, user_id, type, expiry_date) VALUES ('${id}', '${userId}', '${type}', '${expiryDate}')`
    );
  }

  async getRailcards(userId: string): Promise<any[]> {
    return await DatabaseService.query(`SELECT * FROM railcards WHERE user_id = '${userId}'`);
  }

  async addBooking(booking: any): Promise<void> {
    const savings = booking.savings !== undefined ? booking.savings : 'NULL';
    const ticketData = booking.ticketData ? `'${JSON.stringify(booking.ticketData).replace(/'/g, "''")}'` : 'NULL';
    const co2Saved = booking.co2_saved || 12.5; // Mock 12.5kg CO2 saved per journey

    await DatabaseService.execute(
      `INSERT INTO bookings (id, user_id, origin, destination, departure_time, arrival_time, price, is_split_ticket, savings, ticket_data, co2_saved)
       VALUES ('${booking.id}', '${booking.userId}', '${booking.origin}', '${booking.destination}', '${booking.departureTime}', '${booking.arrivalTime}', ${booking.price}, ${booking.isSplitTicket ? 1 : 0}, ${savings}, ${ticketData}, ${co2Saved})`
    );

    // Record Karma Activity
    await this.karmaService.recordActivity(booking.userId, 'booking', { 
      origin: booking.origin, 
      destination: booking.destination 
    });

    if (booking.isSplitTicket) {
      await this.karmaService.recordActivity(booking.userId, 'split_ticket_save');
    }

    // Check for ESG Milestone (every 100kg)
    const totalCo2Result = await DatabaseService.query<{ total: number }>(
      `SELECT SUM(co2_saved) as total FROM bookings WHERE user_id = '${booking.userId}'`
    );
    const totalCo2 = totalCo2Result[0]?.total || 0;
    
    // Simple logic: if total CO2 just crossed a 100kg multiple
    if (Math.floor(totalCo2 / 100) > Math.floor((totalCo2 - co2Saved) / 100)) {
      await this.karmaService.recordActivity(booking.userId, 'esg_milestone');
    }

    // Phase 4: Automated Accounting Integration
    try {
      if (await this.isPlusUser(booking.userId)) {
        console.log(`Triggering automated accounting sync for booking ${booking.id}...`);
        // We do this asynchronously to not block the booking confirmation
        this.accountingService.syncBooking(booking.id).catch(e => {
          console.error(`Async accounting sync failed for booking ${booking.id}:`, e);
        });
      }
    } catch (e) {
      console.error(`Error checking Plus status for accounting sync:`, e);
    }
  }

  async getBookings(userId: string): Promise<any[]> {
    return await DatabaseService.query(`SELECT * FROM bookings WHERE user_id = '${userId}'`);
  }

  async updateDiscordLinkingToken(userId: string, token: string): Promise<void> {
    await DatabaseService.execute(
      `UPDATE users SET discord_link_token = '${token}' WHERE id = '${userId}'`
    );
  }

  async linkDiscordAccount(userId: string, discordId: string): Promise<void> {
    await DatabaseService.execute(
      `UPDATE users SET discord_id = '${discordId}', discord_link_token = NULL WHERE id = '${userId}'`
    );
  }

  async setPioneerCode(userId: string, code: string): Promise<void> {
    const results = await DatabaseService.query<any>(
      `SELECT * FROM promo_codes WHERE code = '${code.toUpperCase()}' AND active = 1`
    );
    const promo = results[0];

    if (!promo) {
      throw new Error('Invalid or inactive beta code.');
    }

    await DatabaseService.execute(
      `UPDATE users SET pioneer_code = '${code.toUpperCase()}' WHERE id = '${userId}'`
    );

    if (promo.reward_tier === 'Plus') {
      if (promo.reward_duration_months === -1) {
        // Lifetime Plus
        await DatabaseService.execute(
          `UPDATE users SET tier = 'Plus', plus_expiry = NULL WHERE id = '${userId}'`
        );
      } else {
        await this.grantPlusStatus(userId, promo.reward_duration_months);
      }
    }
  }

  async isPlusUser(userId: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user) return false;

    // Check for lifetime promo code
    if (user.pioneer_code) {
      const results = await DatabaseService.query<any>(
        `SELECT * FROM promo_codes WHERE code = '${user.pioneer_code.toUpperCase()}' AND active = 1`
      );
      const promo = results[0];
      if (promo && promo.reward_tier === 'Plus' && promo.reward_duration_months === -1) {
        return true;
      }
    }

    // Check tier column (fallback for simple manual updates)
    if ((user as any).tier === 'Plus' && !user.plus_expiry) {
      return true;
    }

    // Check expiry
    if (user.plus_expiry) {
      return new Date(user.plus_expiry) > new Date();
    }

    return false;
  }

  async isLifetimePioneer(userId: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user || !user.pioneer_code) return false;
    
    const results = await DatabaseService.query<any>(
      `SELECT * FROM promo_codes WHERE code = '${user.pioneer_code.toUpperCase()}' AND active = 1`
    );
    const promo = results[0];
    return !!(promo && promo.reward_duration_months === -1);
  }
}
