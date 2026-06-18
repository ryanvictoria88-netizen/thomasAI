import { NLPService } from './nlpService.js';
import type { NLPResult } from './nlpService.js';
import { TicketingService } from '../rail/ticketingService.js';
import type { JourneyOption } from '../rail/ticketingService.js';
import { DarwinService } from '../rail/darwinService.js';
import type { TrainStatus } from '../rail/darwinService.js';
import { UserAccountService } from '../userAccountService.js';
import { randomUUID } from 'node:crypto';
import type { HistoricalDelay } from '../../models/index.js';
import { auditQueue } from '../rail/auditQueue.js';

export interface JourneyRecommendation {
  options: JourneyOption[];
  liveStatus?: TrainStatus[];
  historicalDelays?: HistoricalDelay[];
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
      if (lastBotMessage && lastBotMessage.includes('Reply **1**, **2**, or **3** to book')) {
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
      return this.handleJourneySearch(nlpResult, sessionId);
    }

    if (nlpResult.intent === 'LIVE_STATUS') {
      return this.handleLiveStatus(nlpResult);
    }

    if (nlpResult.intent === 'HISTORICAL_AUDIT') {
      return this.handleHistoricalAudit(nlpResult);
    }

    if (nlpResult.intent === 'BETA_ACTIVATE') {
      return this.handleBetaActivation(nlpResult, sessionId);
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
      message: "I'm not sure how to help with that yet. I can find journeys, check train status, or scan your past journeys for refunds!"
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
    if (!selectedOption) {
      return {
        options: [],
        requiresClarification: false,
        message: "I'm sorry, I couldn't find that booking option anymore. Could you try searching again?"
      };
    }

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

  private async handleJourneySearch(nlpResult: NLPResult, userId?: string): Promise<JourneyRecommendation> {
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

    let userTier = 'Free';
    if (userId) {
      const user = await this.userAccountService.getUser(userId);
      if (user) {
        userTier = user.subscription_status === 'Plus' ? 'Plus' : 'Free';
      }
    }

    return {
      options,
      requiresClarification: false,
      message: this.formatJourneyResponse(origin, destination, options, userTier)
    };
  }

  private formatJourneyResponse(origin: string, destination: string, options: any[], userTier: string): string {
    if (options.length === 0) {
      return `I couldn't find any trains from **${origin}** to **${destination}** for that time.`;
    }

    let msg = `Searching fares for **${origin}** to **${destination}**... 🔍\n\n`;
    
    const splitOption = options.find(o => o.isSplitTicket);
    if (splitOption) {
      msg += `🚂 I've found a **Smart Saving** for you!\n`;
      msg += `Standard Price: £${splitOption.totalStandardPrice.toFixed(2)}\n`;
      msg += `Thomas AI Price: **£${splitOption.price.toFixed(2)}** (You save £${splitOption.savings.toFixed(2)}!)\n\n`;
      
      if (splitOption.reassuranceMsg) {
        msg += `✅ ${splitOption.reassuranceMsg}\n\n`;
      }

      if (userTier === 'Free') {
        const fee = (splitOption.savings * 0.15).toFixed(2);
        msg += `*Note: As you're on our Free plan, a small success fee (£${fee}) applies to these savings.* 💸\n\n`;
      }
    } else {
      msg += `I've found the best options for you:\n\n`;
    }

    options.slice(0, 3).forEach((opt, i) => {
      const dep = new Date(opt.departureTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      const arr = new Date(opt.arrivalTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      
      msg += `${i + 1}️⃣ **${opt.isSplitTicket ? 'Smart Saving (Split)' : 'Standard Option'}**\n`;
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

  private async handleBetaActivation(nlpResult: NLPResult, userId?: string): Promise<JourneyRecommendation> {
    const code = nlpResult.entities.beta_code;
    const id = userId || 'unknown-user';

    if (!code) {
      return {
        options: [],
        requiresClarification: true,
        message: "Please provide your beta activation code."
      };
    }

    try {
      await this.userAccountService.setPioneerCode(id, code);
      return {
        options: [],
        requiresClarification: false,
        message: `🎉 **Code Activated!**\n\nWelcome to the Thomas AI Pioneer program. You now have **Lifetime Thomas AI Plus** access. \n\nBenefit from 0% success fees on all 'Smart Savings' and automated 'Hands-Free' delay claims! 🚀`
      };
    } catch (error) {
      return {
        options: [],
        requiresClarification: false,
        message: `❌ **Invalid Code**\n\nI couldn't validate the code "${code}". Please double check it and try again.`
      };
    }
  }

  private async handleHistoricalAudit(nlpResult: NLPResult): Promise<JourneyRecommendation> {
    const { home_station, work_station } = nlpResult.entities;
    const userId = 'user-1'; // Prototype hardcoded user

    if (!home_station || !work_station) {
      return {
        options: [],
        requiresClarification: true,
        message: "I need both your 'Home' and 'Work' stations to scan your past journeys. What are they?"
      };
    }

    const taskId = await auditQueue.addAudit(userId, home_station, work_station);
    
    // Poll for results (simple backoff/limit for the prototype)
    let task = auditQueue.getTaskStatus(taskId);
    let attempts = 0;
    while (task && (task.status === 'pending' || task.status === 'processing') && attempts < 10) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      task = auditQueue.getTaskStatus(taskId);
      attempts++;
    }

    if (task && task.status === 'completed' && task.results) {
      return {
        options: [],
        historicalDelays: task.results,
        requiresClarification: false,
        message: this.formatHistoricalAuditResponse(home_station, work_station, task.results)
      };
    }

    return {
      options: [],
      requiresClarification: false,
      message: `I'm still scanning the last 28 days for journeys between **${home_station}** and **${work_station}**. It's taking a little longer than usual—I'll keep working on it in the background! 🕵️‍♂️`
    };
  }

  private formatHistoricalAuditResponse(home: string, work: string, delays: HistoricalDelay[]): string {
    if (delays.length === 0) {
      return `I scanned the last 28 days for journeys between **${home}** and **${work}** and found no claimable delays. Your trains have been very punctual! 🚄✨`;
    }

    const totalPotentialRefund = delays.length * 12.50; // Assume avg refund of £12.50 for prototype

    let msg = `📊 **Historical Delay Audit (Last 28 Days)**\n`;
    msg += `Route: **${home}** ↔️ **${work}**\n\n`;
    msg += `I found **${delays.length}** journeys with delays of 15+ minutes that you haven't claimed yet.\n\n`;

    delays.slice(0, 5).forEach(d => {
      msg += `📅 **${d.date}**\n`;
      msg += `   ${d.std} train was ${d.delayMinutes} mins late (Arrived ${d.atd})\n`;
    });

    if (delays.length > 5) {
      msg += `\n...and ${delays.length - 5} more.\n`;
    }

    msg += `\n💰 **Potentially Recoverable Cash: ~£${totalPotentialRefund.toFixed(2)}**\n\n`;
    msg += `Would you like me to draft these claims for you? Just say **"Draft them"**!`;

    return msg;
  }
}
