import { DatabaseService } from "./databaseService.js";
import { randomUUID } from "node:crypto";

export interface KarmaBalance {
  balance: number;
  tier: string;
  next_tier_progress: number;
  lifetime_earned: number;
}

export interface KarmaTransaction {
  id: string;
  date: string;
  points: number;
  description: string;
}

export class KarmaService {
  private static readonly POINTS_MAP: Record<string, number> = {
    booking: 10,
    delay_detected: 50,
    split_ticket_save: 20,
    esg_milestone: 100,
  };

  async getBalance(userId: string): Promise<KarmaBalance> {
    const results = await DatabaseService.query<{ total: number }>(
      `SELECT SUM(points) as total FROM karma_transactions WHERE user_id = '${userId}'`
    );
    const balance = results[0]?.total || 0;

    const lifetimeResults = await DatabaseService.query<{ total: number }>(
      `SELECT SUM(points) as total FROM karma_transactions WHERE user_id = '${userId}' AND points > 0`
    );
    const lifetimeEarned = lifetimeResults[0]?.total || 0;

    // Logic for tiers (simplified for MVP)
    let tier = "Bronze";
    let nextTierThreshold = 1000;
    if (lifetimeEarned >= 5000) {
      tier = "Platinum";
      nextTierThreshold = 10000;
    } else if (lifetimeEarned >= 2500) {
      tier = "Gold";
      nextTierThreshold = 5000;
    } else if (lifetimeEarned >= 1000) {
      tier = "Silver";
      nextTierThreshold = 2500;
    }

    const progress = (lifetimeEarned % nextTierThreshold) / nextTierThreshold;

    return {
      balance,
      tier,
      next_tier_progress: Math.min(progress, 1),
      lifetime_earned: lifetimeEarned,
    };
  }

  async getHistory(userId: string, limit: number = 20, offset: number = 0): Promise<KarmaTransaction[]> {
    const results = await DatabaseService.query<any>(
      `SELECT id, created_at as date, points, description FROM karma_transactions 
       WHERE user_id = '${userId}' 
       ORDER BY created_at DESC 
       LIMIT ${limit} OFFSET ${offset}`
    );
    return results.map((r: any) => ({
      id: r.id,
      date: r.date,
      points: r.points,
      description: r.description,
    }));
  }

  async recordActivity(userId: string, activityType: string, metadata?: any): Promise<void> {
    const points = KarmaService.POINTS_MAP[activityType] || 0;
    if (points === 0) return;

    const id = randomUUID();
    const description = this.formatDescription(activityType, metadata);
    const metadataStr = metadata ? JSON.stringify(metadata).replace(/'/g, "''") : "NULL";

    await DatabaseService.execute(
      `INSERT INTO karma_transactions (id, user_id, points, activity_type, description, metadata)
       VALUES ('${id}', '${userId}', ${points}, '${activityType}', '${description}', '${metadataStr}')`
    );
  }

  private formatDescription(activityType: string, metadata?: any): string {
    switch (activityType) {
      case "booking":
        return `Booking: ${metadata?.origin || "Unknown"} to ${metadata?.destination || "Unknown"}`;
      case "delay_detected":
        return `Delay Repay Bonus (${metadata?.toc || "Train Operator"})`;
      case "split_ticket_save":
        return `Split-ticket Savings Bonus`;
      case "esg_milestone":
        return `ESG Milestone: CO2 Reduction`;
      default:
        return "Karma Activity";
    }
  }

  async getAvailablePerks(userId: string): Promise<any[]> {
    const balance = (await this.getBalance(userId)).balance;
    const allPerks = [
      { id: "p1", partner: "Leon", name: "Free Coffee", cost: 500, type: "barcode" },
      { id: "p2", partner: "Amazon", name: "£5 Voucher", cost: 1000, type: "code" },
      { id: "p3", partner: "LNER", name: "First Class Upgrade", cost: 2000, type: "digital" },
    ];

    return allPerks.filter(p => p.cost <= balance);
  }

  async redeemPerk(userId: string, perkId: string): Promise<any> {
    const balance = (await this.getBalance(userId)).balance;
    const allPerks = [
      { id: "p1", partner: "Leon", name: "Free Coffee", cost: 500, type: "barcode" },
      { id: "p2", partner: "Amazon", name: "£5 Voucher", cost: 1000, type: "code" },
      { id: "p3", partner: "LNER", name: "First Class Upgrade", cost: 2000, type: "digital" },
    ];

    const perk = allPerks.find(p => p.id === perkId);
    if (!perk) throw new Error("Perk not found");
    if (perk.cost > balance) throw new Error("Insufficient balance");

    const id = randomUUID();
    await DatabaseService.execute(
      `INSERT INTO karma_transactions (id, user_id, points, activity_type, description)
       VALUES ('${id}', '${userId}', -${perk.cost}, 'redemption', 'Redeemed: ${perk.name}')`
    );

    return {
      redemptionId: randomUUID(),
      status: "success",
      code: "KARMA-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
      expiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };
  }
}
