import axios from 'axios';

export interface HSPJourney {
  rid: string;
  std: string;
  atd: string;
  sta: string;
  ata: string;
  date: string;
}

export class HSPClient {
  private user: string | undefined;
  private pass: string | undefined;
  private baseUrl = 'https://hsp-prod.rockshore.net/api/v1';

  constructor() {
    this.user = process.env.HSP_USER;
    this.pass = process.env.HSP_PASSWORD;
  }

  async getServiceMetrics(fromLoc: string, toLoc: string, fromDate: string, toDate: string) {
    if (!this.user || !this.pass) {
      throw new Error('HSP credentials not configured');
    }

    const auth = Buffer.from(`${this.user}:${this.pass}`).toString('base64');
    
    // This is a placeholder for the actual HSP API call structure
    // HSP often requires specific time windows and location codes (CRS)
    try {
      const response = await axios.post(`${this.baseUrl}/serviceMetrics`, {
        from_loc: fromLoc,
        to_loc: toLoc,
        from_date: fromDate,
        to_date: toDate,
        from_time: '0000',
        to_time: '2359',
        days: 'WEEKDAY'
      }, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('HSP API Error:', error);
      throw error;
    }
  }
}
