import axios from 'axios';
import { parseStringPromise } from 'xml2js';
import { DatabaseService } from '../databaseService.js';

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
  private token: string | null;
  private endpoint = 'https://lite.realtime.nationalrail.co.uk/OpenLDBWS/ldb11.asmx';

  constructor() {
    this.token = process.env.DARWIN_TOKEN || null;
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
