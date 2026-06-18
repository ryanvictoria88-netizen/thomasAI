import { jest } from '@jest/globals';
import { JourneyPlanner } from '../../src/services/nlp/journeyPlanner.js';
import { DatabaseService } from '../../src/services/databaseService.js';
import { UserAccountService } from '../../src/services/userAccountService.js';
import { DelayRepayService } from '../../src/services/claims/delayRepayService.js';
import { ClaimSubmissionWorker } from '../../src/services/claims/submitter.js';
// We need to mock external services if we want to run this in a restricted environment
// but the task says "simulates the full lifecycle in a staging environment".
// I'll try to use the actual classes but mock the Darwin and NLP network calls if needed.
describe('Full Thomas AI Lifecycle Integration Test', () => {
    const testUserIdPlus = 'test-plus-' + Date.now();
    const testUserIdFree = 'test-free-' + Date.now();
    beforeAll(async () => {
        const userAccountService = new UserAccountService();
        // Create Plus User
        await userAccountService.createUser({
            id: testUserIdPlus,
            name: 'Integration Plus User',
            email: `${testUserIdPlus}@example.com`,
            preferences: 'Plus'
        });
        // Update tier to Plus (UserAccountService.createUser might not handle tier yet if I didn't update it)
        await DatabaseService.execute(`UPDATE users SET tier = 'Plus' WHERE id = '${testUserIdPlus}'`);
        // Create Free User
        await userAccountService.createUser({
            id: testUserIdFree,
            name: 'Integration Free User',
            email: `${testUserIdFree}@example.com`,
            preferences: 'Free'
        });
    });
    test('End-to-End Lifecycle for Plus User (Auto-Submission)', async () => {
        const journeyPlanner = new JourneyPlanner();
        const delayRepayService = new DelayRepayService();
        const submissionWorker = new ClaimSubmissionWorker();
        // 1. User searches for a journey
        console.log('Step 1: Journey Search');
        const searchResult = await journeyPlanner.planJourney('Get me from London to Oxford', [], testUserIdPlus);
        expect(searchResult.message).toContain('Searching fares');
        // 2. User books the first option
        console.log('Step 2: Booking');
        const bookingResult = await journeyPlanner.planJourney('1', [
            { role: 'user', parts: [{ text: 'Get me from London to Oxford' }] },
            { role: 'model', parts: [{ text: searchResult.message }] }
        ], testUserIdPlus);
        expect(bookingResult.message).toContain('Booking Confirmed');
        // 3. Detection Engine identifies eligibility
        // Manually trigger check for the booking we just created
        console.log('Step 3: Detection');
        // Find the booking ID
        const bookings = await DatabaseService.query(`SELECT id FROM bookings WHERE user_id = '${testUserIdPlus}'`);
        const bookingId = bookings[0].id;
        // We need to ensure DarwinService returns a delay for this booking.
        // The current DarwinService mock returns mock-2 with a 30m delay for '21:15' (now current hour).
        // Our booking is created with the current time from journeyPlanner.
        await delayRepayService.monitorBookings();
        // 4. Verify claim status is ELIGIBLE_FOR_CLAIM (for Plus)
        console.log('Step 4: Tiered Logic Verification (Plus)');
        const claims = await DatabaseService.query(`SELECT * FROM claims WHERE booking_id = '${bookingId}'`);
        expect(claims.length).toBe(1);
        expect(claims[0].status).toBe('ELIGIBLE_FOR_CLAIM');
        // 5. Submission Engine processes the claim
        console.log('Step 5: Submission');
        await submissionWorker.run();
        // 6. Verify claim status is SUBMITTED and reference is logged
        const finalClaims = await DatabaseService.query(`SELECT * FROM claims WHERE booking_id = '${bookingId}'`);
        expect(finalClaims[0].status).toBe('SUBMITTED');
        expect(finalClaims[0].reference_number).toBeDefined();
    }, 30000); // 30s timeout for Playwright/DB
    test('End-to-End Lifecycle for Free User (Awaiting Approval)', async () => {
        const journeyPlanner = new JourneyPlanner();
        const delayRepayService = new DelayRepayService();
        // 1. User searches and books
        const searchResult = await journeyPlanner.planJourney('Bristol to London', [], testUserIdFree);
        await journeyPlanner.planJourney('1', [
            { role: 'user', parts: [{ text: 'Bristol to London' }] },
            { role: 'model', parts: [{ text: searchResult.message }] }
        ], testUserIdFree);
        const bookings = await DatabaseService.query(`SELECT id FROM bookings WHERE user_id = '${testUserIdFree}'`);
        const bookingId = bookings[0].id;
        // 2. Detection
        await delayRepayService.monitorBookings();
        // 3. Verify status is AWAITING_USER_APPROVAL
        const claims = await DatabaseService.query(`SELECT * FROM claims WHERE booking_id = '${bookingId}'`);
        expect(claims[0].status).toBe('AWAITING_USER_APPROVAL');
        // 4. Simulate user 'YES' via webhook logic (we can call the code directly or simulate request)
        // For integration test, let's simulate the DB update that the webhook would do
        await DatabaseService.execute(`UPDATE claims SET status = 'ELIGIBLE_FOR_CLAIM' WHERE id = '${claims[0].id}'`);
        // 5. Submission
        await new ClaimSubmissionWorker().run();
        // 6. Final verification
        const finalClaims = await DatabaseService.query(`SELECT * FROM claims WHERE id = '${claims[0].id}'`);
        expect(finalClaims[0].status).toBe('SUBMITTED');
    }, 30000);
});
//# sourceMappingURL=full_lifecycle.test.js.map