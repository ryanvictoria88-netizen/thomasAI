import { Router } from 'express';
import axios from 'axios';
import { DatabaseService } from '../services/databaseService.js';
import { UserAccountService } from '../services/userAccountService.js';
import { DiscordService } from '../services/discordService.js';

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

  const userAccountService = new UserAccountService();
  let user = await userAccountService.getUser(From);

  // Auto-register user if they don't exist
  if (!user) {
    console.log(`New user detected: ${From}. Checking waitlist...`);
    // Try to find them in the waitlist by phone (if we had email, we'd check that, but From is phone)
    // For now, let's assume we just create a new user.
    // If they were on the waitlist, we might need a way to link phone to email.
    // In a real system, the waitlist might have been emailed a link with a token.
    
    await userAccountService.createUser({
      id: From,
      name: 'Thomas AI User', // Placeholder
      email: `${From}@whatsapp.com` // Placeholder
    });
    user = await userAccountService.getUser(From);
  }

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

  // Handle Pioneer Code
  const bodyUpper = Body?.trim().toUpperCase();
  const pioneerCodes = ['THOMAS100', 'BETA_PIONEER', 'REENGAGE2026', 'SORRY2026'];
  
  if (pioneerCodes.includes(bodyUpper)) {
    try {
      const userAccountService = new UserAccountService();
      const user = await userAccountService.getUser(From);
      
      if (user) {
        await userAccountService.setPioneerCode(From, bodyUpper);
        const token = DiscordService.generateLinkToken();
        await userAccountService.updateDiscordLinkingToken(From, token);
        
        const isLifetime = bodyUpper === 'SORRY2026' || bodyUpper === 'THOMAS100'; // THOMAS100 upgraded to lifetime as per lead
        const rewardMsg = isLifetime 
          ? "You've been granted **Lifetime Beta Pioneer** status (0% fees forever)!" 
          : "You've been granted 1 month of Thomas AI Plus.";

        res.type('text/xml');
        return res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Message>
        <Body>🎖️ Pioneer code accepted! ${rewardMsg} 

To join our private Discord and claim your Beta Pioneer badge, join here: https://discord.gg/thomasai

Once you join, type this command in any channel:
/link ${token}

Welcome to the inner circle! 🚆✨</Body>
    </Message>
</Response>`.trim());
      }
    } catch (err) {
      console.error('Error handling pioneer code:', err);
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
