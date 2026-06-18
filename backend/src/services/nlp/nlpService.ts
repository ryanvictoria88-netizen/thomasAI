import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import * as dotenv from "dotenv";

dotenv.config();

export interface NLPEntities {
  origin: string | null;
  destination: string | null;
  date: string | null;
  time: string | null;
  time_type: "DEPART_AFTER" | "ARRIVE_BEFORE";
  passengers: number;
  railcards: string[];
  beta_code?: string | null;
  delay_duration?: string | null;
  ticket_id?: string | null;
  station_name?: string | null;
  home_station?: string | null;
  work_station?: string | null;
}

export interface NLPResult {
  intent: "JOURNEY_SEARCH" | "LIVE_STATUS" | "DELAY_REPAY" | "ACCOUNT_MANAGEMENT" | "GENERAL_ASSISTANCE" | "HISTORICAL_AUDIT" | "BETA_ACTIVATE";
  entities: NLPEntities;
  requires_clarification: boolean;
  clarification_message: string | null;
}

export class NLPService {
  private model: GenerativeModel | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const genAI = new GoogleGenerativeAI(apiKey);
      this.model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    } else {
      console.warn("GEMINI_API_KEY not found. NLPService will run in mock mode.");
    }
  }

  async parseMessage(message: string, history: any[] = []): Promise<NLPResult> {
    if (!this.model) {
      return this.mockParse(message);
    }

    const systemPrompt = `
You are the NLP engine for Thomas AI, an intelligent UK rail assistant. 
Your goal is to parse user travel requests into structured JSON.
You will be provided with the current message and the conversation history.

INSTRUCTIONS:
1. Identify the 'intent'.
   - 'JOURNEY_SEARCH': Finding a new train journey.
   - 'LIVE_STATUS': Checking the real-time board for a station.
   - 'DELAY_REPAY': Filing a refund for a delayed train.
   - 'HISTORICAL_AUDIT': Scanning past journeys for unclaimed refunds (e.g., "Scan my month", "Audit my route", "Check my Reading to Paddington trips for April").
   - 'BETA_ACTIVATE': Activating a beta access code (e.g., "Activate code THOMAS100", "I have a beta code", "THOMAS100").
   - 'ACCOUNT_MANAGEMENT': Updating user preferences or railcards.


2. Extract entities:
   - origin: Starting station for search.
   - destination: End station for search.
   - date: YYYY-MM-DD format if provided.
   - time: HH:MM format if provided.
   - passengers: Number of people (default 1).
   - railcards: List of railcards mentioned.
   - station_name: Single station for status checks.
   - home_station: User's start station for regular commute audit.
   - work_station: User's end station for regular commute audit.
   - beta_code: The alpha-numeric activation code provided.

3. For 'HISTORICAL_AUDIT':
   - If the user says "Scan my commute" or similar, use 'home_station' and 'work_station'.
   - If they specify stations like "Audit my Reading to Paddington trips", set 'home_station' to "Reading" and 'work_station' to "Paddington".
   - Try to extract the time period if possible (e.g., "last 28 days", "this month").

4. If crucial information is missing for an intent, set 'requires_clarification' to true and provide a helpful 'clarification_message'.

RESPONSE FORMAT (JSON ONLY):
{
  "intent": "...",
  "entities": { ... },
  "requires_clarification": boolean,
  "clarification_message": "..." | null
}
`;

    try {
      const chat = this.model.startChat({
        history: history.map(h => ({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.parts[0].text }]
        })),
        generationConfig: {
          responseMimeType: "application/json",
        }
      });

      const result = await chat.sendMessage([
        { text: systemPrompt },
        { text: `USER MESSAGE: ${message}` }
      ]);

      const response = await result.response;
      const text = response.text();
      const jsonMatch = text.match(/\{.*\}/s);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as NLPResult;
      }
      throw new Error("Failed to extract JSON from model response");
    } catch (error) {
      console.error("Gemini API error:", error);
      return this.mockParse(message);
    }
  }

  private mockParse(message: string): NLPResult {
    const lowerMsg = message.toLowerCase();
    console.log('mockParse input:', lowerMsg);

    if (lowerMsg.includes("hello") || lowerMsg.includes("hi") || lowerMsg.includes("hey")) {
      return {
        intent: "GENERAL_ASSISTANCE",
        entities: {
          origin: null,
          destination: null,
          date: null,
          time: null,
          time_type: "DEPART_AFTER",
          passengers: 1,
          railcards: []
        },
        requires_clarification: false,
        clarification_message: "Hi! I'm Thomas, your intelligent rail assistant. 🚆"
      };
    }

    if (lowerMsg.includes("scan") || lowerMsg.includes("audit") || lowerMsg.includes("past month")) {
      let home = "Bristol Temple Meads";
      let work = "London Paddington";

      if (lowerMsg.includes("oxford")) {
        work = "Oxford";
      }

      return {
        intent: "HISTORICAL_AUDIT",
        entities: {
          origin: null,
          destination: null,
          date: null,
          time: null,
          time_type: "DEPART_AFTER",
          passengers: 1,
          railcards: [],
          home_station: home,
          work_station: work
        },
        requires_clarification: false,
        clarification_message: null
      };
    }

    if (lowerMsg.includes("london") || lowerMsg.includes("bristol") || lowerMsg.includes("oxford") || lowerMsg.includes("get me to")) {
      let origin = null;
      let destination = null;
      if (lowerMsg.includes("from london")) origin = "London";
      else if (lowerMsg.includes("from bristol")) origin = "Bristol";
      else if (lowerMsg.includes("from oxford")) origin = "Oxford";

      if (lowerMsg.includes("to london")) destination = "London";
      else if (lowerMsg.includes("to bristol")) destination = "Bristol";
      else if (lowerMsg.includes("to oxford")) destination = "Oxford";

      // Fallbacks
      if (!origin && lowerMsg.includes("bristol to")) origin = "Bristol";
      if (!origin && lowerMsg.includes("london to")) origin = "London";
      if (!destination && lowerMsg.includes("to oxford")) destination = "Oxford";
      if (!destination && lowerMsg.includes("to london")) destination = "London";

      return {
        intent: "JOURNEY_SEARCH",
        entities: {
          origin,
          destination,
          date: null,
          time: null,
          time_type: "DEPART_AFTER",
          passengers: 1,
          railcards: []
        },
        requires_clarification: !origin || !destination,
        clarification_message: !origin ? "Where are you starting from?" : (!destination ? "Where do you want to go?" : null)
      };
    }

    if (lowerMsg.includes("status") || lowerMsg.includes("on time") || lowerMsg.includes("departure")) {
      return {
        intent: "LIVE_STATUS",
        entities: {
          origin: null,
          destination: null,
          date: null,
          time: null,
          time_type: "DEPART_AFTER",
          passengers: 1,
          railcards: [],
          station_name: "Euston"
        },
        requires_clarification: false,
        clarification_message: null
      };
    }

    if (lowerMsg.includes("thomas100") || lowerMsg.includes("activate") || lowerMsg.includes("beta code")) {
      const words = message.split(/\s+/);
      const code = words.find(w => {
        const clean = w.replace(/[^A-Z0-9]/gi, "").toUpperCase();
        return clean.length >= 5 && !["ACTIVATE", "CODE", "BETA"].includes(clean);
      });

      return {
        intent: "BETA_ACTIVATE",
        entities: {
          origin: null,
          destination: null,
          date: null,
          time: null,
          time_type: "DEPART_AFTER",
          passengers: 1,
          railcards: [],
          beta_code: code ? code.replace(/[^A-Z0-9]/gi, "").toUpperCase() : null
        },
        requires_clarification: !code,
        clarification_message: !code ? "Please provide your beta activation code." : null
      };
    }

    return {
      intent: "GENERAL_ASSISTANCE",
      entities: {
        origin: null,
        destination: null,
        date: null,
        time: null,
        time_type: "DEPART_AFTER",
        passengers: 1,
        railcards: []
      },
      requires_clarification: false,
      clarification_message: null
    };
  }
}
