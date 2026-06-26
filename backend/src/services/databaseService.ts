import { createClient } from '@libsql/client';
import dotenv from 'dotenv';

dotenv.config();

export class DatabaseService {
  private static client = createClient({
    url: process.env.DATABASE_URL || 'file:local.db',
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

  /**
   * Initializes the database schema.
   * Call this when the app starts.
   */
  static async init() {
    console.log('Initializing Database Schema...');
    
    // Users table
    await this.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE,
        tier TEXT DEFAULT 'Free',
        preferences TEXT,
        referral_code TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Railcards table
    await this.execute(`
      CREATE TABLE IF NOT EXISTS railcards (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        expiry_date TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Bookings table
    await this.execute(`
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        origin TEXT NOT NULL,
        destination TEXT NOT NULL,
        departure_time TEXT NOT NULL,
        arrival_time TEXT NOT NULL,
        price REAL NOT NULL,
        is_split_ticket INTEGER DEFAULT 0,
        savings REAL,
        ticket_data TEXT,
        toc_name TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Claims table (Delay Repay)
    await this.execute(`
      CREATE TABLE IF NOT EXISTS claims (
        id TEXT PRIMARY KEY,
        booking_id TEXT NOT NULL,
        status TEXT NOT NULL,
        result TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id)
      )
    `);

    // Waitlist table
    await this.execute(`
      CREATE TABLE IF NOT EXISTS waitlist (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tasks table (for internal team management if needed)
    await this.execute(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        status TEXT DEFAULT 'backlog',
        assigned_to TEXT,
        result TEXT
      )
    `);

    console.log('Database Schema Initialized.');
  }

  /**
   * Executes a SQL query and returns the results.
   */
  static async query<T>(sql: string, params: any[] = []): Promise<T[]> {
    try {
      const result = await this.client.execute({ sql, args: params });
      return result.rows as unknown as T[];
    } catch (error) {
      console.error('Database Query Error:', error, 'SQL:', sql);
      throw error;
    }
  }

  /**
   * Executes a SQL command that doesn't return rows.
   */
  static async execute(sql: string, params: any[] = []): Promise<void> {
    try {
      await this.client.execute({ sql, args: params });
    } catch (error) {
      console.error('Database Execution Error:', error, 'SQL:', sql);
      throw error;
    }
  }
}
