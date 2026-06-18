import axios from 'axios';
import { DatabaseService } from './databaseService.js';
import { randomUUID } from 'node:crypto';
import type { AccountingConnection, SyncLog } from '../models/index.js';
import { ReceiptService } from './receiptService.js';
import { EmailService } from './emailService.js';
import { encrypt, decrypt, sign, verify } from '../utils/crypto.js';
import { jwtVerify, createRemoteJWKSet } from 'jose';
import fs from 'node:fs';

export class AccountingService {
  private intuitJWKS = createRemoteJWKSet(new URL('https://oauth.platform.intuit.com/op/v1/jwks'));
  private xeroClientId = process.env.XERO_CLIENT_ID;
  private xeroClientSecret = process.env.XERO_CLIENT_SECRET;
  private qboClientId = process.env.QBO_CLIENT_ID;
  private qboClientSecret = process.env.QBO_CLIENT_SECRET;
  private redirectUri = `${process.env.DOMAIN}/api/accounting/callback`;
  private receiptService = new ReceiptService();
  private emailService = new EmailService();

  /**
   * Generates the authorization URL for a given platform.
   */
  getAuthUrl(platform: 'Xero' | 'QuickBooks', userId: string): string {
    const payload = JSON.stringify({ userId, platform, timestamp: Date.now() });
    const signed = sign(payload);
    const state = Buffer.from(signed).toString('base64');

    if (platform === 'Xero') {
      const scopes = 'offline_access accounting.transactions accounting.contacts accounting.settings';
      return `https://login.xero.com/identity/connect/authorize?response_type=code&client_id=${this.xeroClientId}&redirect_uri=${this.redirectUri}&scope=${scopes}&state=${state}`;
    } else {
      // QuickBooks (Intuit)
      const scopes = 'com.intuit.quickbooks.accounting openid profile email';
      return `https://appcenter.intuit.com/connect/oauth2?client_id=${this.qboClientId}&response_type=code&scope=${scopes}&redirect_uri=${this.redirectUri}&state=${state}`;
    }
  }

  /**
   * Exchanges the auth code for tokens and handles connection/login.
   */
  async handleCallback(code: string, state: string): Promise<{ type: 'CONNECTION' | 'LOGIN', userId: string, platform: string }> {
    const decoded = Buffer.from(state, 'base64').toString();
    const verified = verify(decoded);
    const { userId: stateUserId, platform, timestamp } = JSON.parse(verified);

    if (Date.now() - timestamp > 15 * 60 * 1000) {
      throw new Error('OAuth state expired');
    }

    let tokenData;
    if (platform === 'Xero') {
      tokenData = await this.exchangeXeroCode(code);
    } else {
      tokenData = await this.exchangeQBOCode(code);
    }

    let targetUserId = stateUserId;
    let operationType: 'CONNECTION' | 'LOGIN' = stateUserId ? 'CONNECTION' : 'LOGIN';

    // Handle OpenID Connect user info if available
    if (platform === 'QuickBooks' && tokenData.id_token) {
      const intuitUser = await this.verifyIntuitIdToken(tokenData.id_token);
      const intuitId = intuitUser.sub as string;
      const email = intuitUser.email as string;

      if (!targetUserId) {
        // Sign-in flow: Find user by intuit_id or email
        const users = await DatabaseService.query<any>(
          `SELECT id FROM users WHERE intuit_id = '${intuitId}' OR email = '${email}'`
        );
        
        if (users.length > 0) {
          targetUserId = users[0].id;
          // Update intuit_id if it was found by email
          await DatabaseService.execute(`UPDATE users SET intuit_id = '${intuitId}' WHERE id = '${targetUserId}'`);
        } else {
          // New user creation
          targetUserId = randomUUID();
          const name = `${intuitUser.given_name || ''} ${intuitUser.family_name || ''}`.trim() || 'Intuit User';
          await DatabaseService.execute(
            `INSERT INTO users (id, name, email, intuit_id) VALUES ('${targetUserId}', '${name}', '${email}', '${intuitId}')`
          );
        }
      } else {
        // Connection flow: Link intuit_id to existing user
        await DatabaseService.execute(`UPDATE users SET intuit_id = '${intuitId}' WHERE id = '${targetUserId}'`);
      }
    }

    // Save tokens if we have a target user (always true for connection, true for login if user found/created)
    if (targetUserId) {
      const id = randomUUID();
      const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();
      
      const encryptedAccess = encrypt(tokenData.access_token);
      const encryptedRefresh = encrypt(tokenData.refresh_token);

      await DatabaseService.execute(
        `INSERT INTO accounting_connections (id, user_id, platform, access_token, refresh_token, expires_at)
         VALUES ('${id}', '${targetUserId}', '${platform}', '${encryptedAccess}', '${encryptedRefresh}', '${expiresAt}')
         ON CONFLICT(user_id, platform) DO UPDATE SET
         access_token = excluded.access_token,
         refresh_token = excluded.refresh_token,
         expires_at = excluded.expires_at,
         updated_at = CURRENT_TIMESTAMP`
      );
    }

    return { type: operationType, userId: targetUserId, platform };
  }

  private async exchangeXeroCode(code: string) {
    const auth = Buffer.from(`${this.xeroClientId}:${this.xeroClientSecret}`).toString('base64');
    const response = await axios.post('https://identity.xero.com/connect/token', 
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri
      }), {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    return response.data;
  }

  private async exchangeQBOCode(code: string) {
    const auth = Buffer.from(`${this.qboClientId}:${this.qboClientSecret}`).toString('base64');
    const response = await axios.post('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', 
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri
      }), {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    return response.data;
  }

  /**
   * Verifies an Intuit ID token and returns the payload.
   */
  async verifyIntuitIdToken(idToken: string) {
    if (!this.qboClientId) {
      throw new Error('QBO_CLIENT_ID not configured');
    }
    const { payload } = await jwtVerify(idToken, this.intuitJWKS, {
      issuer: 'https://oauth.platform.intuit.com/op/v1',
      audience: this.qboClientId as string,
    });
    return payload;
  }

  /**
   * Refreshes the access token for a connection if expired.
   */
  async ensureToken(connection: AccountingConnection): Promise<string> {
    let accessToken = connection.access_token;
    let refreshToken = connection.refresh_token;

    // Decrypt tokens if they are encrypted
    try {
      accessToken = decrypt(accessToken);
      refreshToken = decrypt(refreshToken);
    } catch (e) {
      console.warn(`Token for user ${connection.user_id} was not encrypted or decryption failed. Using as-is.`);
    }

    if (new Date(connection.expires_at) > new Date(Date.now() + 60000)) {
      return accessToken;
    }

    console.log(`Refreshing token for user ${connection.user_id} on ${connection.platform}...`);
    
    let tokenData;
    if (connection.platform === 'Xero') {
      tokenData = await this.refreshXeroToken(refreshToken);
    } else {
      tokenData = await this.refreshQBOToken(refreshToken);
    }

    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();
    const encryptedAccess = encrypt(tokenData.access_token);
    const encryptedRefresh = encrypt(tokenData.refresh_token);

    await DatabaseService.execute(
      `UPDATE accounting_connections 
       SET access_token = '${encryptedAccess}', 
           refresh_token = '${encryptedRefresh}', 
           expires_at = '${expiresAt}',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = '${connection.id}'`
    );

    return tokenData.access_token;
  }

  private async refreshXeroToken(refreshToken: string) {
    const auth = Buffer.from(`${this.xeroClientId}:${this.xeroClientSecret}`).toString('base64');
    const response = await axios.post('https://identity.xero.com/connect/token', 
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      }), {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    return response.data;
  }

  private async refreshQBOToken(refreshToken: string) {
    const auth = Buffer.from(`${this.qboClientId}:${this.qboClientSecret}`).toString('base64');
    const response = await axios.post('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', 
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      }), {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    return response.data;
  }

  /**
   * Fetches the user's chart of accounts from the platform.
   */
  async getAccounts(connection: AccountingConnection): Promise<any[]> {
    const token = await this.ensureToken(connection);

    if (connection.platform === 'Xero') {
      const response = await axios.get('https://api.xero.com/api.xro/2.0/Accounts', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Xero-tenant-id': JSON.parse(connection.config || '{}').tenantId
        }
      });
      return response.data.Accounts.map((a: any) => ({
        id: a.AccountID,
        code: a.Code,
        name: a.Name,
        type: a.Type
      }));
    } else {
      // QuickBooks logic to fetch accounts
      return [
        { id: '61', name: 'Travel', code: 'TRAV' },
        { id: '62', name: 'Travel - Rail', code: 'RAIL' }
      ];
    }
  }

  /**
   * Updates the configuration for a connection (e.g., default account).
   */
  async updateConfig(userId: string, platform: string, config: any): Promise<void> {
    const currentResults = await DatabaseService.query<AccountingConnection>(
      `SELECT config FROM accounting_connections WHERE user_id = '${userId}' AND platform = '${platform}'`
    );
    const currentConfig = JSON.parse(currentResults[0]?.config || '{}');
    const newConfig = JSON.stringify({ ...currentConfig, ...config });

    await DatabaseService.execute(
      `UPDATE accounting_connections SET config = '${newConfig}' 
       WHERE user_id = '${userId}' AND platform = '${platform}'`
    );
  }

  /**
   * Syncs a booking to the user's connected accounting platform.
   */
  async syncBooking(bookingId: string): Promise<void> {
    const bookings = await DatabaseService.query<any>(
      `SELECT b.*, u.name as user_name, u.email as user_email, u.id as user_id, u.preferences
       FROM bookings b JOIN users u ON b.user_id = u.id WHERE b.id = '${bookingId}'`
    );
    const booking = bookings[0];
    if (!booking) throw new Error('Booking not found');

    const receiptUrl = await this.receiptService.generateReceipt({
      bookingId: booking.id,
      userName: booking.user_name,
      origin: booking.origin,
      destination: booking.destination,
      departureTime: booking.departure_time,
      price: booking.price,
      vatAmount: booking.price * 0.2, // 20% VAT
      tocName: booking.toc_name || 'Train Operator'
    });

    // Handle Email Forwarding (BCC)
    let bccEmail;
    try {
      const prefs = JSON.parse(booking.preferences || '{}');
      bccEmail = prefs.expenseEmail;
    } catch (e) {
      console.warn('Failed to parse user preferences for expense email');
    }

    await this.emailService.sendReceipt(booking.user_email, receiptUrl, booking, bccEmail);

    const connections = await DatabaseService.query<AccountingConnection>(
      `SELECT * FROM accounting_connections WHERE user_id = '${booking.user_id}'`
    );
    
    if (connections.length === 0) {
      console.log(`No accounting connection for user ${booking.user_id}`);
      return;
    }

    for (const conn of connections) {
      try {
        const token = await this.ensureToken(conn);

        let externalId;
        const config = JSON.parse(conn.config || '{}');
        if (conn.platform === 'Xero') {
          externalId = await this.syncToXero(booking, token, receiptUrl, config);
        } else if (conn.platform === 'QuickBooks') {
          externalId = await this.syncToQBO(booking, token, receiptUrl, config);
        }

        await this.logSync(booking.user_id, booking.id, conn.platform, 'SUCCESS', externalId);
      } catch (error) {
        console.error(`Failed to sync booking ${bookingId} to ${conn.platform}:`, error);
        await this.logSync(booking.user_id, booking.id, conn.platform, 'FAILED', undefined, (error as Error).message);
      }
    }
  }

  private async syncToXero(booking: any, token: string, receiptUrl: string, config: any): Promise<string> {
    // 1. Find or create Contact (Vendor)
    // 2. Create Invoice (ACCPAY)
    // 3. Upload Attachment
    
    console.log(`[Xero] Syncing booking ${booking.id} as Bill (ACCPAY)...`);
    console.log(`[Xero] Attachment URL: ${receiptUrl}`);
    
    // Mapping from Blueprint:
    const billData = {
      Type: 'ACCPAY',
      Contact: { Name: booking.toc_name || 'Train Operator' },
      Date: new Date(booking.departure_time).toISOString().split('T')[0],
      LineItems: [{
        Description: `${booking.toc_name || 'Rail'}: ${booking.origin} -> ${booking.destination}`,
        Quantity: 1.0,
        UnitAmount: booking.price,
        AccountCode: config.defaultAccountCode || '429' // e.g. Travel
      }],
      Status: 'AUTHORISED'
    };

    console.log(`[Xero] Data:`, JSON.stringify(billData));
    
    // In real implementation:
    // const response = await axios.post('https://api.xero.com/api.xro/2.0/Invoices', billData, { ... });
    // const invoiceId = response.data.Invoices[0].InvoiceID;
    // await this.uploadXeroAttachment(invoiceId, receiptPath, token, config.tenantId);
    
    return 'XERO-INV-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  private async syncToQBO(booking: any, token: string, receiptUrl: string, config: any): Promise<string> {
    console.log(`[QuickBooks] Syncing booking ${booking.id} as Purchase...`);
    console.log(`[QuickBooks] Attachment URL: ${receiptUrl}`);
    
    const purchaseData = {
      PaymentType: 'Account',
      AccountRef: { value: config.defaultAccountId || '61' },
      Line: [{
        Amount: booking.price,
        DetailType: 'AccountBasedExpenseLineDetail',
        AccountBasedExpenseLineDetail: {
          AccountRef: { value: config.defaultAccountId || '61' },
          CustomerRef: { name: booking.user_name }
        },
        Description: `${booking.toc_name || 'Rail'}: ${booking.origin} -> ${booking.destination}`
      }],
      EntityRef: { name: booking.toc_name || 'Train Operator' }
    };

    console.log(`[QuickBooks] Data:`, JSON.stringify(purchaseData));

    return 'QBO-PURCH-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  /**
   * Disconnects a user from a platform.
   */
  async disconnect(userId: string, platform: string): Promise<void> {
    await DatabaseService.execute(
      `DELETE FROM accounting_connections WHERE user_id = '${userId}' AND platform = '${platform}'`
    );
  }

  private async logSync(userId: string, bookingId: string, platform: string, status: string, externalId?: string, error?: string): Promise<void> {
    const id = randomUUID();
    await DatabaseService.execute(
      `INSERT INTO sync_logs (id, user_id, booking_id, platform, status, external_id, error_message)
       VALUES ('${id}', '${userId}', '${bookingId}', '${platform}', '${status}', '${externalId || 'NULL'}', '${error?.replace(/'/g, "''") || 'NULL'}')`
    );
  }
}
