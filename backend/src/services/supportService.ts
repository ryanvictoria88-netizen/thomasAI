import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import fs from 'node:fs';
import path from 'node:path';
import * as dotenv from "dotenv";

dotenv.config();

export interface SupportResponse {
  answer: string;
  suggested_actions: string[];
  handover_required: boolean;
}

export class SupportService {
  private model: GenerativeModel | null = null;
  private knowledgeBase: string = "";

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const genAI = new GoogleGenerativeAI(apiKey);
      this.model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    }
    
    this.loadKnowledgeBase();
  }

  private loadKnowledgeBase() {
    try {
      const kbPath = '/home/team/shared/support_knowledge_base.md';
      if (fs.existsSync(kbPath)) {
        this.knowledgeBase = fs.readFileSync(kbPath, 'utf-8');
      } else {
        console.warn("Support knowledge base file not found.");
      }
    } catch (error) {
      console.error("Error loading knowledge base:", error);
    }
  }

  async getSupportResponse(query: string, history: any[] = []): Promise<SupportResponse> {
    if (!this.model) {
      return {
        answer: "I'm currently in offline mode. Please try again later or type 'Speak to a human'.",
        suggested_actions: ["Speak to a human"],
        handover_required: query.toLowerCase().includes("human")
      };
    }

    const systemPrompt = `
You are Thomas AI Support, a helpful assistant for a UK rail travel app.
Your goal is to answer user queries using ONLY the provided Knowledge Base.

KNOWLEDGE BASE:
${this.knowledgeBase}

INSTRUCTIONS:
1. Be polite, empathetic, and professional.
2. Use the Knowledge Base to provide accurate answers about booking, Delay Repay, split-ticketing, and Thomas AI Plus.
3. If the answer is not in the Knowledge Base, admit you don't know and suggest speaking to a human.
4. If the user explicitly asks to "speak to a human", "talk to a real person", or seems extremely frustrated, set 'handover_required' to true.
5. Provide a list of 'suggested_actions' (e.g., "Check refund status", "Upgrade to Plus", "Speak to a human").

RESPONSE FORMAT (JSON ONLY):
{
  "answer": "string",
  "suggested_actions": ["string"],
  "handover_required": boolean
}
`;

    try {
      const chat = this.model.startChat({
        history: history.map(h => ({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: typeof h.parts[0].text === 'string' ? h.parts[0].text : JSON.stringify(h.parts[0].text) }]
        })),
        generationConfig: {
          responseMimeType: "application/json",
        }
      });

      const result = await chat.sendMessage([
        { text: systemPrompt },
        { text: `USER QUERY: ${query}` }
      ]);

      const response = await result.response;
      const text = response.text();
      const jsonMatch = text.match(/\{.*\}/s);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as SupportResponse;
      }
      throw new Error("Failed to parse support response");
    } catch (error) {
      console.error("Support Service error:", error);
      return {
        answer: "I'm having trouble processing your request. Would you like to speak to a human?",
        suggested_actions: ["Speak to a human"],
        handover_required: true
      };
    }
  }
}
