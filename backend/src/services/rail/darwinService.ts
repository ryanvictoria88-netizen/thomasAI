import axios from 'axios';
import { parseStringPromise } from 'xml2js';
import { DatabaseService } from '../databaseService.js';
import type { HistoricalDelay } from '../../models/index.js';
import { HSPClient } from './hspClient.js';

export interface TrainStatus {
  serviceId: string;
  std: string; // Scheduled Time of Departure
  etd: string; // Estimated Time of Departure
  platform: string | null;
  destination: string;
  operator: string;
  isCancelled: boolean;
  cancelReason: string | null;
}

export class DarwinService {
  private token: string | undefined;
  private endpoint = 'https://lite.realtime.nationalrail.co.uk/OpenLDBWS/ldb11.asmx';
  private hspClient: HSPClient;

  constructor() {
    this.token = process.env.DARWIN_TOKEN;
    this.hspClient = new HSPClient();
  }

  /**
   * Fetches the departure board for a given CRS code.
   */
  async getDepartures(crs: string): Promise<TrainStatus[]> {
    if (!this.token) {
      console.warn('DARWIN_TOKEN not found. Returning mock departures.');
      return this.getMockDepartures(crs);
    }

    const xml = `
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:typ="http://thalesgroup.com/RTTI/2013-11-28/Token/types" xmlns:ldb="http://thalesgroup.com/RTTI/2017-10-01/ldb/">
   <soapenv:Header>
      <typ:AccessToken>
         <typ:TokenValue>${this.token}</typ:TokenValue>
      </typ:AccessToken>
   </soapenv:Header>
   <soapenv:Body>
      <ldb:GetDepartureBoardRequest>
         <ldb:numRows>10</ldb:numRows>
         <ldb:crs>${crs}</ldb:crs>
      </ldb:GetDepartureBoardRequest>
   </soapenv:Body>
</soapenv:Envelope>
    `.trim();

    try {
      const response = await axios.post(this.endpoint, xml, {
        headers: {
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': 'http://thalesgroup.com/RTTI/2017-10-01/ldb/GetDepartureBoard',
        },
      });

      const result = await parseStringPromise(response.data);
      const body = result['soap:Envelope']?.['soap:Body']?.[0];
      const responseNode = body?.['GetDepartureBoardResponse']?.[0];
      const resultNode = responseNode?.['GetStationBoardResult']?.[0];
      const services = resultNode?.['trainServices']?.[0]?.['service'] || [];

      return services.map((s: any) => ({
        serviceId: s['serviceID']?.[0],
        std: s['std']?.[0],
        etd: s['etd']?.[0],
        platform: s['platform']?.[0] || null,
        destination: s['destination']?.[0]?.['location']?.[0]?.['locationName']?.[0],
        operator: s['operator']?.[0],
        isCancelled: s['etd']?.[0] === 'Cancelled',
        cancelReason: s['cancelReason']?.[0] || null,
      }));
    } catch (error) {
      console.error('Darwin API error:', error);
      return this.getMockDepartures(crs);
    }
  }

  /**
   * Fetches historical delays for a given route in the last 28 days.
   * Note: This is a prototype mock that mimics HSP API behavior.
   */
  async getHistoricalDelays(origin: string, destination: string): Promise<HistoricalDelay[]> {
    console.log(`Fetching historical delays for ${origin} to ${destination}...`);
    
    const fromCrs = await this.lookupCrs(origin);
    const toCrs = await this.lookupCrs(destination);

    if (fromCrs && toCrs) {
      try {
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
        
        const fromDate = thirtyDaysAgo.toISOString().split('T')[0] || '';
        const toDate = now.toISOString().split('T')[0] || '';

        // Try using the real HSP API if credentials are provided
        const metrics = await this.hspClient.getServiceMetrics(fromCrs, toCrs, fromDate, toDate);
        
        // If we get here and metrics has data, map it.
        // For now, if metrics is empty or throws, we'll fall back to mock to keep prototype working.
        if (metrics && metrics.Services && metrics.Services.length > 0) {
          return metrics.Services.map((s: any) => {
            const delayMinutes = parseInt(s.serviceAttributesMetrics?.delayMinutes || '0');
            const isCancelled = s.serviceAttributesMetrics?.isCancelled === 'true';
            return {
              date: s.serviceAttributesMetrics?.date || fromDate,
              std: s.serviceAttributesMetrics?.scheduledDepartureTime || '08:00',
              atd: s.serviceAttributesMetrics?.actualDepartureTime || '08:00',
              delayMinutes,
              origin,
              destination,
              isClaimable: isCancelled || delayMinutes >= 15,
              isCancelled,
              cancelReason: s.serviceAttributesMetrics?.cancelReason || null
            };
          });
        }
      } catch (error) {
        console.warn('HSP API failed or credentials missing, falling back to mock.', error);
      }
    }

    // Fallback to mock implementation
    await new Promise(resolve => setTimeout(resolve, 1000));
    const delays: HistoricalDelay[] = [];
    const now = new Date();
    for (let i = 1; i <= 28; i++) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0] as string;
      if (i % 4 === 0) {
        const delayMinutes = 15 + Math.floor(Math.random() * 45);
        delays.push({
          date: dateStr,
          std: '08:15',
          atd: this.addMinutes('08:15', delayMinutes),
          delayMinutes,
          origin,
          destination,
          isClaimable: delayMinutes >= 15,
          isCancelled: false
        });
      }
      
      // Cancellation every 10 days
      if (i % 10 === 0) {
        delays.push({
          date: dateStr,
          std: '09:15',
          atd: '00:00',
          delayMinutes: 0,
          origin,
          destination,
          isClaimable: true,
          isCancelled: true,
          cancelReason: 'Technical fault'
        });
      }

      if (i % 7 === 0) {
        const delayMinutes = 20 + Math.floor(Math.random() * 30);
        delays.push({
          date: dateStr,
          std: '17:45',
          atd: this.addMinutes('17:45', delayMinutes),
          delayMinutes,
          origin,
          destination,
          isClaimable: delayMinutes >= 15,
          isCancelled: false
        });
      }
    }
    return delays;
  }

  private addMinutes(time: string, mins: number): string {
    const parts = time.split(':').map(Number);
    const h = parts[0] || 0;
    const m = parts[1] || 0;
    const date = new Date();
    date.setHours(h, m + mins);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }

  /**
   * Looks up a CRS code for a given station name from the database.
   */
  async lookupCrs(stationName: string): Promise<string | null> {
    try {
      const results = await DatabaseService.query<{ crs: string }>(
        `SELECT crs FROM stations WHERE name LIKE '%${stationName.replace(/'/g, "''")}%' LIMIT 1`
      );
      return results[0]?.crs || null;
    } catch (error) {
      console.error('Station lookup error:', error);
      return null;
    }
  }

  private getMockDepartures(crs: string): TrainStatus[] {
    const now = new Date();
    // Match the 45 mins ago hour
    const baseTime = new Date(now.getTime() - 45 * 60 * 1000);
    const hour = baseTime.getUTCHours().toString().padStart(2, '0');

    return [
      {
        serviceId: 'mock-1',
        std: `${hour}:15`, // Match the mock fare departure
        etd: `${hour}:45`, // 30 min delay
        platform: '1',
        destination: 'Oxford', // Destination should match booking
        operator: 'GWR',
        isCancelled: false,
        cancelReason: null,
      },
      {
        serviceId: 'mock-2',
        std: `${hour}:20`,
        etd: `${hour}:50`, // 30 min delay
        platform: '2',
        destination: 'London',
        operator: 'GWR',
        isCancelled: false,
        cancelReason: null,
      },
    ];
  }
}
