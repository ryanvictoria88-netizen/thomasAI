import axios from 'axios';

export class WhatsAppService {
  /**
   * Sends an outbound WhatsApp message.
   * In a real scenario, this would use the Twilio API.
   * For this mock, we log it and possibly store it in a mock outbox.
   */
  async sendMessage(to: string, body: string): Promise<void> {
    console.log(`[WhatsApp Outbound] To: ${to}, Message: ${body}`);
    
    // If we want to test the full loop, we could potentially hit a local mock endpoint
    // but for now, logging is sufficient as a "mock harness".
    // In a real environment, we'd do:
    // await twilioClient.messages.create({ from: 'whatsapp:+...', to: `whatsapp:${to}`, body });
  }
}
