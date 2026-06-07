import { DatabaseService } from './databaseService.js';
import type { User } from '../models/index.js';
import crypto from 'crypto';

export class UserAccountService {
  async createUser(user: User): Promise<void> {
    const preferences = user.preferences ? `'${user.preferences.replace(/'/g, "''")}'` : 'NULL';
    await DatabaseService.execute(
      `INSERT INTO users (id, name, email, preferences) VALUES ('${user.id}', '${user.name.replace(/'/g, "''")}', '${user.email.replace(/'/g, "''")}', ${preferences})`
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
    
    await DatabaseService.execute(
      `INSERT INTO bookings (id, user_id, origin, destination, departure_time, arrival_time, price, is_split_ticket, savings, ticket_data) 
       VALUES ('${booking.id}', '${booking.userId}', '${booking.origin}', '${booking.destination}', '${booking.departureTime}', '${booking.arrivalTime}', ${booking.price}, ${booking.isSplitTicket ? 1 : 0}, ${savings}, ${ticketData})`
    );
  }

  async getBookings(userId: string): Promise<any[]> {
    return await DatabaseService.query(`SELECT * FROM bookings WHERE user_id = '${userId}'`);
  }
}
