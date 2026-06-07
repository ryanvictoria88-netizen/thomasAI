import { NLPService } from './nlpService.js';
import type { NLPResult } from './nlpService.js';
import { TicketingService } from '../rail/ticketingService.js';
import type { JourneyOption } from '../rail/ticketingService.js';
import { DarwinService } from '../rail/darwinService.js';
import type { TrainStatus } from '../rail/darwinService.js';
import { UserAccountService } from '../userAccountService.js';
import { randomUUID } from 'node:crypto';

export interface JourneyRecommendation {
  options: JourneyOption[];
  liveStatus?: TrainStatus[];
  requiresClarification: boolean;
  message: string | null;
}

export class JourneyPlanner {
  private nlpService: NLPService;
  private ticketingService: TicketingService;
  private darwinService: DarwinService;
  private userAccountService: UserAccountService;

  constructor() {
    this.nlpService = new NLPService();
    this.ticketingService = new TicketingService();
    this.darwinService = new DarwinService();
    this.userAccountService = new UserAccountService();
  }

  /**
   * Orchestrates the journey planning flow.
   */
  async planJourney(query: string, history: any[] = [], sessionId?: string): Promise<JourneyRecommendation> {
    console.log(`planJourney: query="${query}", sessionId=${sessionId}, history.length=${history.length}`);
    // 0. Handle "Reply X to book" logic
    if (/^[123]$/.test(query.trim()) && history.length > 0) {
      const lastBotMessage = history.findLast(m => m.role === 'model')?.parts[0]?.text;
      console.log(`planJourney: lastBotMessage="${lastBotMessage}"`);
      if (lastBotMessage && lastBotMessage.includes('Reply **1**, **2**, or **3** to book')) {
        console.log('planJourney: Handing off to handleBookingSelection');
        return this.handleBookingSelection(query.trim(), history, sessionId);
      }
    }

    // 1. Call NLPService to parse user input
    const nlpResult = await this.nlpService.parseMessage(query, history);
    console.log('NLP Result:', JSON.stringify(nlpResult, null, 2));

    if (nlpResult.requires_clarification) {
      return {
        options: [],
        requiresClarification: true,
        message: nlpResult.clarification_message
      };
    }

    if (nlpResult.intent === 'JOURNEY_SEARCH') {
      return this.handleJourneySearch(nlpResult);
    }

    if (nlpResult.intent === 'LIVE_STATUS') {
      return this.handleLiveStatus(nlpResult);
    }

    if (nlpResult.intent === 'GENERAL_ASSISTANCE') {
      return {
        options: [],
        requiresClarification: false,
        message: nlpResult.clarification_message || "How can I help you today?"
      };
    }

    return {
      options: [],
      requiresClarification: false,
      message: "I'm not sure how to help with that yet. I can find journeys or check train status!"
    };
  }

  private async handleBookingSelection(selection: string, history: any[], sessionId?: string): Promise<JourneyRecommendation> {
    const userId = sessionId || 'unknown-user';
    const index = parseInt(selection) - 1;
    
    const options = await this.ticketingService.searchFares({
      fromStation: 'London Paddington',
      toStation: 'Oxford',
      outboundDateTime: new Date().toISOString(),
      isArriveBy: false,
      passengers: 1
    });

    const selectedOption = options[index] || options[0];

    const bookingId = `book-${randomUUID().substring(0, 8)}`;
    await this.userAccountService.addBooking({
      id: bookingId,
      userId: userId,
      origin: selectedOption.origin,
      destination: selectedOption.destination,
      departureTime: selectedOption.departureTime,
      arrivalTime: selectedOption.arrivalTime,
      price: selectedOption.price,
      isSplitTicket: selectedOption.isSplitTicket,
      savings: selectedOption.savings,
      toc_name: 'GWR' // Default for mock
    });

    return {
      options: [selectedOption],
      requiresClarification: false,
      message: `✅ **Booking Confirmed!**\n\nI've booked your ticket from **${selectedOption.origin}** to **${selectedOption.destination}**.\n\nDeparture: ${new Date(selectedOption.departureTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}\nPrice: £${selectedOption.price.toFixed(2)}\n\nI'll monitor this journey for you and let you know if there are any delays! 🚂`
    };
  }

  private async handleJourneySearch(nlpResult: NLPResult): Promise<JourneyRecommendation> {
    const { origin, destination, date, time, time_type, passengers } = nlpResult.entities;

    if (!origin || !destination) {
      return {
        options: [],
        requiresClarification: true,
        message: "I need both an origin and a destination to find trains for you."
      };
    }

    // 2. Call TicketingService to find fares
    const outboundDateTime = date && time ? `${date}T${time}:00Z` : new Date().toISOString();
    
    const options = await this.ticketingService.searchFares({
      fromStation: origin,
      toStation: destination,
      outboundDateTime,
      isArriveBy: time_type === 'ARRIVE_BEFORE',
      passengers: passengers || 1
    });

    return {
      options,
      requiresClarification: false,
      message: this.formatJourneyResponse(origin, destination, options)
    };
  }

  private formatJourneyResponse(origin: string, destination: string, options: any[]): string {
    if (options.length === 0) {
      return `I couldn't find any trains from **${origin}** to **${destination}** for that time.`;
    }

    let msg = `Searching fares for **${origin}** to **${destination}**... 🔍\n\n`;
    
    const splitOption = options.find(o => o.isSplitTicket);
    if (splitOption) {
      msg += `I've found a great deal for you! By splitting your ticket, you save **£${splitOption.savings.toFixed(2)}**. \n\n✅ You stay on the same train the whole time.\n\n`;
    } else {
      msg += `I've found the best options for you:\n\n`;
    }

    options.slice(0, 3).forEach((opt, i) => {
      const dep = new Date(opt.departureTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      const arr = new Date(opt.arrivalTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      
      msg += `${i + 1}️⃣ **${opt.isSplitTicket ? 'Split-Ticket Option' : 'Standard Option'}**\n`;
      msg += `🕒 ${dep} — ${arr}\n`;
      msg += `💰 **£${opt.price.toFixed(2)}**${opt.isSplitTicket ? ` (Save £${opt.savings.toFixed(2)}!)` : ''}\n\n`;
    });

    msg += `Reply **1**, **2**, or **3** to book.`;
    return msg;
  }

  private async handleLiveStatus(nlpResult: NLPResult): Promise<JourneyRecommendation> {
    const stationName = nlpResult.entities.station_name;

    if (!stationName) {
      return {
        options: [],
        requiresClarification: true,
        message: "Which station's live status would you like to check?"
      };
    }

    const crs = await this.darwinService.lookupCrs(stationName);
    if (!crs) {
      return {
        options: [],
        requiresClarification: true,
        message: `I couldn't find a station called "${stationName}". Could you double check the name?`
      };
    }

    const liveStatus = await this.darwinService.getDepartures(crs);

    return {
      options: [],
      liveStatus,
      requiresClarification: false,
      message: this.formatLiveStatusResponse(stationName, crs, liveStatus)
    };
  }

  private formatLiveStatusResponse(stationName: string, crs: string, liveStatus: any[]): string {
    if (liveStatus.length === 0) {
      return `I couldn't find any live departures for **${stationName}** [${crs}] at the moment.`;
    }

    let msg = `Live departures for **${stationName}** [${crs}]:\n\n`;

    liveStatus.slice(0, 5).forEach(s => {
      msg += `🚆 **${s.std}** to ${s.destination}\n`;
      msg += `   Status: ${s.etd === 'On time' ? '✅ On time' : `⚠️ ${s.etd}`}\n`;
      if (s.platform) msg += `   Platform: ${s.platform}\n`;
      msg += `\n`;
    });

    return msg.trim();
  }
}
