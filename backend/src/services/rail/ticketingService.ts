import axios from "axios";
import { DatabaseService } from "../databaseService.js";

export interface JourneyOption {
  id: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  isSplitTicket: boolean;
  savings?: number;
  totalStandardPrice?: number;
  splits?: string[];
  reassuranceMsg?: string;
}

export class TicketingService {
  private baseUrl: string;
  private apiKey: string | null;

  constructor() {
    this.baseUrl = process.env.TRAINSPLIT_API_URL || "https://api.trainsplit.com/v1"; // Placeholder
    this.apiKey = process.env.TRAINSPLIT_API_KEY || null;
  }

  /**
   * Searches for rail fares using the TrainSplit B2B API.
   * Includes split-ticketing optimization.
   */
  async searchFares(params: {
    fromStation: string;
    toStation: string;
    outboundDateTime: string;
    isArriveBy: boolean;
    passengers: number;
  }): Promise<JourneyOption[]> {
    console.log(`Searching fares from ${params.fromStation} to ${params.toStation} at ${params.outboundDateTime}`);

    if (!this.apiKey) {
      console.warn("TRAINSPLIT_API_KEY not found. Returning mock fares.");
      return this.getMockFares(params);
    }

    try {
      // In a real scenario, this would follow TrainSplit's specific request/response schema.
      // 1. Map NLP query to TrainSplit API request
      // 2. Execute call
      // 3. Process results, calculating savings and applying Reassurance Logic (Condition 19 check)
      
      const response = await axios.get(`${this.baseUrl}/search`, {
        params: {
          origin: params.fromStation,
          destination: params.toStation,
          time: params.outboundDateTime,
          isArriveBy: params.isArriveBy,
          passengers: params.passengers,
          apiKey: this.apiKey
        }
      });

      // Mapping logic placeholder
      return response.data.map((j: any) => ({
        id: j.id,
        origin: j.origin,
        destination: j.destination,
        departureTime: j.departureTime,
        arrivalTime: j.arrivalTime,
        price: j.price,
        isSplitTicket: j.isSplit,
        savings: j.savings,
        totalStandardPrice: j.standardPrice,
        splits: j.splitDetails,
        reassuranceMsg: j.isSameTrain ? "Stay on the same train the whole time! 🛋️" : "Quick change required at the split station."
      }));

    } catch (error) {
      console.error("TrainSplit API error:", error);
      return this.getMockFares(params);
    }
  }

  private getMockFares(params: { fromStation: string; toStation: string; outboundDateTime: string }): JourneyOption[] {
    const now = new Date();
    // Use an hour ago so it's in the [now-2h, now+30m] window for prototypes
    const baseTime = new Date(now.getTime() - 45 * 60 * 1000);
    const dateStr = baseTime.toISOString().split('T')[0];
    const hour = baseTime.getUTCHours().toString().padStart(2, '0');

    return [
      {
        id: "journey-1",
        origin: params.fromStation,
        destination: params.toStation,
        departureTime: `${dateStr}T${hour}:15:00Z`,
        arrivalTime: `${dateStr}T${hour}:45:00Z`,
        price: 45.50,
        isSplitTicket: false
      },
      {
        id: "journey-2",
        origin: params.fromStation,
        destination: params.toStation,
        departureTime: `${dateStr}T${hour}:20:00Z`,
        arrivalTime: `${dateStr}T${hour}:50:00Z`,
        price: 32.20,
        isSplitTicket: true,
        savings: 13.30,
        totalStandardPrice: 45.50,
        splits: [`${params.fromStation} to York`, `York to ${params.toStation}`],
        reassuranceMsg: "Good news: You stay on the same train the whole time. 🛋️"
      }
    ];
  }
}
