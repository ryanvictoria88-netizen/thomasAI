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
  delay_duration?: string | null;
  ticket_id?: string | null;
  station_name?: string | null;
}

export interface NLPResult {
  intent: "JOURNEY_SEARCH" | "LIVE_STATUS" | "DELAY_REPAY" | "ACCOUNT_MANAGEMENT" | "GENERAL_ASSISTANCE";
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
2. Extract all relevant 'entities'.
3. Normalize dates to YYYY-MM-DD and times to HH:MM.
4. If a station name is ambiguous, use the most likely official National Rail station name.
5. If required information (like origin or destination for a journey search) is missing, check the conversation history. If still missing, set the field to null and flag 'requires_clarification': true.

OUTPUT FORMAT (JSON):
{
  "intent": "JOURNEY_SEARCH" | "LIVE_STATUS" | "DELAY_REPAY" | "ACCOUNT_MANAGEMENT" | "GENERAL_ASSISTANCE",
  "entities": {
    "origin": string | null,
    "destination": string | null,
    "date": string | null,
    "time": string | null,
    "time_type": "DEPART_AFTER" | "ARRIVE_BEFORE",
    "passengers": number,
    "railcards": string[],
    "delay_duration": string | null,
    "ticket_id": string | null,
    "station_name": string | null
  },
  "requires_clarification": boolean,
  "clarification_message": string | null
}
`;

    try {
      const chat = this.model.startChat({
        history: history,
        generationConfig: {
          maxOutputTokens: 1000,
        },
      });

      const result = await chat.sendMessage([systemPrompt, message]);
      const response = await result.response;
      const text = response.text();
      
      // Attempt to find and parse JSON block
      const jsonMatch = text.match(/\{[\s\S]*\}/);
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
      console.log('Matched greeting');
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
        clarification_message: "Hi! I'm Thomas, your intelligent rail assistant. 🚆 I'm here to save you time and money.\n\nI'll find you the cheapest split-tickets, track your train for live delays, and even auto-claim refunds if you're late.\n\nWhere can I take you today?"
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
