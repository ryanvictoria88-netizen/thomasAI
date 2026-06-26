import { Router } from 'express';
import axios from 'axios';
import { DatabaseService } from '../services/databaseService.js';

const router = Router();

// Simple mock store for Twilio messages
const mockMessages: any[] = [];

/**
 * WhatsApp Webhook (Twilio)
 * Twilio sends POST requests with form-urlencoded data.
 */
router.post('/webhook', async (req, res) => {
  const { Body, From, MessageSid, NumMedia } = req.body;

  console.log(`Received WhatsApp message from ${From}: ${Body} (${NumMedia} media files)`);

  // Handle incoming media (future ticket scanning)
  if (parseInt(NumMedia) > 0) {
    // For now just acknowledge receipt of media
    console.log(`Media received: ${req.body.MediaUrl0}`);
  }

  // Handle 'YES' for claim approval
  if (Body?.trim().toUpperCase() === 'YES') {
    try {
      // Find the most recent claim awaiting approval for this user
      const claims = await DatabaseService.query<any>(
        `SELECT c.id FROM claims c 
         JOIN bookings b ON c.booking_id = b.id 
         WHERE b.user_id = '${From}' AND c.status = 'AWAITING_USER_APPROVAL'
         ORDER BY c.created_at DESC LIMIT 1`
      );

      if (claims.length > 0) {
        await DatabaseService.execute(
          `UPDATE claims SET status = 'ELIGIBLE_FOR_CLAIM' WHERE id = '${claims[0].id}'`
        );
        
        res.type('text/xml');
        return res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Message>
        <Body>Perfect! I'm filing that Delay Repay claim for you now. I'll let you know once it's submitted. 🚂✅</Body>
    </Message>
</Response>`.trim());
      }
    } catch (err) {
      console.error('Error handling YES approval:', err);
    }
  }

  // 1. Forward to our internal /chat endpoint
  try {
    const chatResponse = await axios.post(`http://localhost:${process.env.PORT || 3000}/chat`, {
      message: Body || '',
      sessionId: From
    });

    const botMessage = chatResponse.data.message;

    // 2. Respond to Twilio (TwiML XML)
    res.type('text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Message>
        <Body>${escapeXml(botMessage)}</Body>
    </Message>
</Response>`.trim());

  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    res.type('text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Message>
        <Body>Sorry, I encountered an error processing your request. Please try again later.</Body>
    </Message>
</Response>`.trim());
  }
});

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&"']/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '"': return '&quot;';
      case "'": return '&apos;';
      default: return c;
    }
  });
}

/**
 * Mock harness to simulate incoming WhatsApp messages
 */
router.post('/mock/incoming', async (req, res) => {
  const { message, from, numMedia, mediaUrl } = req.body;
  
  // Simulate Twilio request
  const twilioPayload: any = {
    Body: message,
    From: from || 'whatsapp:+1234567890',
    MessageSid: `SM${Math.random().toString(36).substring(2)}`,
    NumMedia: numMedia || '0'
  };

  if (parseInt(numMedia || '0') > 0) {
    twilioPayload.MediaUrl0 = mediaUrl || 'https://example.com/ticket.jpg';
    twilioPayload.MediaContentType0 = 'image/jpeg';
  }

  try {
    const response = await axios.post(`http://localhost:${process.env.PORT || 3000}/whatsapp/webhook`, twilioPayload);
    res.json({
      status: 'simulated',
      twiml: response.data
    });
  } catch (error) {
    console.error('Simulation failed:', error);
    res.status(500).json({ error: 'Simulation failed' });
  }
});

export default router;
