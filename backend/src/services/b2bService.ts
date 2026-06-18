import { DatabaseService } from './databaseService.js';
import { DarwinService } from './rail/darwinService.js';
import { type User, type Company } from "../models/index.js";

export class B2BService {
  private darwinService: DarwinService;

  constructor() {
    this.darwinService = new DarwinService();
  }

  async getStats(companyId: string) {
    const stats = await DatabaseService.query<any>(`
      SELECT 
        SUM(b.savings) as total_savings,
        COUNT(DISTINCT b.user_id) as active_users,
        (SELECT COUNT(*) FROM claims c JOIN bookings b2 ON c.booking_id = b2.id JOIN users u2 ON b2.user_id = u2.id WHERE u2.company_id = '${companyId}') as recovered_claims
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      WHERE u.company_id = '${companyId}'
    `);

    const employeeCount = await DatabaseService.query<any>(`
      SELECT COUNT(*) as total FROM users WHERE company_id = '${companyId}'
    `);

    const activeJourneys = await DatabaseService.query<any>(`
      SELECT COUNT(*) as active FROM bookings b
      JOIN users u ON b.user_id = u.id
      WHERE u.company_id = '${companyId}'
      AND b.departure_time <= datetime('now')
      AND b.arrival_time >= datetime('now')
    `);

    const totalSavings = stats[0]?.total_savings || 0;
    const activeUsers = stats[0]?.active_users || 0;
    const recoveredClaims = stats[0]?.recovered_claims || 0;
    const totalEmployees = employeeCount[0]?.total || 0;

    return {
      totalSavings,
      activeUsers,
      recoveredClaims,
      totalEmployees,
      adoptionRate: totalEmployees > 0 ? (activeUsers / totalEmployees) * 100 : 0,
      activeJourneys: activeJourneys[0]?.active || 0,
      co2Saved: totalSavings * 0.5 // Mock calculation: 0.5kg per £ saved
    };
  }

  async getEmployees(companyId: string) {
    return await DatabaseService.query(`
      SELECT 
        id, name, email, role,
        (SELECT SUM(savings) FROM bookings WHERE user_id = users.id) as lifetime_savings
      FROM users
      WHERE company_id = '${companyId}'
    `);
  }

  async getDutyOfCare(companyId: string) {
    const activeBookings = await DatabaseService.query<any>(`
      SELECT 
        b.id, b.user_id, u.name as employee_name, b.origin, b.destination, b.departure_time, b.arrival_time
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      WHERE u.company_id = '${companyId}'
      AND b.departure_time <= datetime('now', '+30 minutes')
      AND b.arrival_time >= datetime('now', '-30 minutes')
    `);

    const reports = [];
    for (const b of activeBookings) {
      const crs = await this.darwinService.lookupCrs(b.origin);
      let status = 'On schedule';
      if (crs) {
        try {
          const departures = await this.darwinService.getDepartures(crs);
          const scheduledTime = new Date(b.departure_time);
          const stdStr = `${scheduledTime.getUTCHours().toString().padStart(2, '0')}:${scheduledTime.getUTCMinutes().toString().padStart(2, '0')}`;
          const service = departures.find(s => s.std === stdStr);
          if (service) {
            status = service.etd === 'On time' ? 'On time' : `Delayed: ${service.etd}`;
          }
        } catch (e) {
          console.error(`Error fetching status for ${b.id}:`, e);
        }
      }
      reports.push({
        ...b,
        status
      });
    }
    return reports;
  }

  async inviteEmployee(companyId: string, email: string, name: string) {
    const id = `user-${Math.random().toString(36).substring(2, 11)}`;
    await DatabaseService.execute(`
      INSERT INTO users (id, name, email, company_id, role, tier)
      VALUES ('${id}', '${name}', '${email}', '${companyId}', 'USER', 'Plus')
    `);
    return { id, email, status: 'invited' };
  }
}
