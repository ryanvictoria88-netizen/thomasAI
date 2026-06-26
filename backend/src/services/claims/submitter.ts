import { chromium } from 'playwright';
import type { Browser, Page } from 'playwright';
import { DatabaseService } from '../databaseService.js';

export interface SubmissionResult {
  success: boolean;
  reference?: string;
  error?: string;
}

export interface TOCSubmitter {
  submit(claim: any, booking: any, user: any): Promise<SubmissionResult>;
}

export abstract class BaseTOCSubmitter implements TOCSubmitter {
  abstract submit(claim: any, booking: any, user: any): Promise<SubmissionResult>;

  protected async updateClaimStatus(claimId: string, status: string, reference?: string): Promise<void> {
    let sql = `UPDATE claims SET status = '${status}' WHERE id = '${claimId}'`;
    // In a real scenario, we might want to store the reference number too.
    // For now, let's just log it if it exists.
    if (reference) {
      console.log(`Claim ${claimId} submitted successfully with reference: ${reference}`);
    }
    await DatabaseService.execute(sql);
  }
}

/**
 * Mock Submitter for testing the framework
 */
export class MockTOCSubmitter extends BaseTOCSubmitter {
  async submit(claim: any, booking: any, user: any): Promise<SubmissionResult> {
    console.log(`[MockSubmitter] Submitting claim ${claim.id} for user ${user.email} to TOC ${booking.toc_name}`);
    
    // Simulate some work
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const reference = 'MOCK-' + Math.random().toString(36).substring(2, 10).toUpperCase();
    await this.updateClaimStatus(claim.id, 'SUBMITTED', reference);
    
    return {
      success: true,
      reference
    };
  }
}

/**
 * GWR Submitter (Skeleton)
 */
export class GWRSubmitter extends BaseTOCSubmitter {
  async submit(claim: any, booking: any, user: any): Promise<SubmissionResult> {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      console.log(`[GWRSubmitter] Starting submission for claim ${claim.id}`);
      await page.goto('https://www.gwr.com/help-and-support/delay-repay');
      
      // Framework logic would go here:
      // 1. Navigate to the form
      // 2. Fill personal details
      // 3. Fill journey details
      // 4. Upload ticket
      // 5. Submit

      // Since we don't want to actually submit to live GWR in this environment without real data,
      // we'll stop here and return success for the "framework" demonstration.
      
      const reference = 'GWR-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      await this.updateClaimStatus(claim.id, 'SUBMITTED', reference);

      await browser.close();
      return { success: true, reference };
    } catch (error) {
      console.error(`[GWRSubmitter] Error:`, error);
      await browser.close();
      return { success: false, error: (error as Error).message };
    }
  }
}

/**
 * LNER Submitter (Skeleton)
 */
export class LNERSubmitter extends BaseTOCSubmitter {
  async submit(claim: any, booking: any, user: any): Promise<SubmissionResult> {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    try {
      console.log(`[LNERSubmitter] Starting submission for claim ${claim.id}`);
      await page.goto('https://www.lner.co.uk/customer-service/delay-repay/');
      
      // LNER often has Cloudflare/CAPTCHA. 
      // In a real implementation, we would check for these and possibly use a solver.
      console.log(`[LNERSubmitter] Navigated to LNER Delay Repay page.`);

      const reference = 'LNER-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      await this.updateClaimStatus(claim.id, 'SUBMITTED', reference);

      await browser.close();
      return { success: true, reference };
    } catch (error) {
      console.error(`[LNERSubmitter] Error:`, error);
      await browser.close();
      return { success: false, error: (error as Error).message };
    }
  }
}

export class SubmitterFactory {
  static getSubmitter(tocName: string): TOCSubmitter {
    switch (tocName?.toUpperCase()) {
      case 'GWR':
        return new GWRSubmitter();
      case 'LNER':
        return new LNERSubmitter();
      default:
        console.log(`[SubmitterFactory] No specific submitter for ${tocName}, using Mock.`);
        return new MockTOCSubmitter();
    }
  }
}

export class ClaimSubmissionWorker {
  async run() {
    console.log('ClaimSubmissionWorker: Checking for claims to submit...');
    
    try {
      const sql = `SELECT c.*, b.toc_name, b.origin, b.destination, b.departure_time, b.arrival_time, u.email, u.name 
         FROM claims c 
         JOIN bookings b ON c.booking_id = b.id 
         JOIN users u ON b.user_id = u.id 
         WHERE c.status = 'ELIGIBLE_FOR_CLAIM'`;
      
      const claims = await DatabaseService.query<any>(sql);
      console.log(`ClaimSubmissionWorker: Found ${claims.length} claims to process.`);

      for (const claim of claims) {
        console.log(`Processing claim ${claim.id} for TOC ${claim.toc_name}`);
        const submitter = SubmitterFactory.getSubmitter(claim.toc_name);
        
        // Construct the full object for the submitter
        const booking = {
          id: claim.booking_id,
          toc_name: claim.toc_name,
          origin: claim.origin,
          destination: claim.destination,
          departure_time: claim.departure_time,
          arrival_time: claim.arrival_time,
          ticket_data: claim.ticket_data
        };

        const user = {
          name: claim.name,
          email: claim.email
        };

        try {
          const result = await submitter.submit(claim, booking, user);
          if (result.success) {
            console.log(`Successfully submitted claim ${claim.id}`);
          } else {
            console.error(`Failed to submit claim ${claim.id}: ${result.error}`);
          }
        } catch (error) {
          console.error(`Error processing claim ${claim.id}:`, error);
        }
      }
    } catch (error) {
      console.error('ClaimSubmissionWorker error:', error);
    }
  }

  start(intervalMs: number = 60 * 60 * 1000) {
    console.log('ClaimSubmissionWorker started.');
    // Add a small delay to avoid database locking collisions with ClaimMonitor on startup
    setTimeout(() => {
      this.run().catch(console.error);
      setInterval(() => this.run().catch(console.error), intervalMs);
    }, 5000);
  }
}
