import { DelayRepayService } from '../../../src/services/claims/delayRepayService.js';
import { DatabaseService } from '../../../src/services/databaseService.js';
import { UserAccountService } from '../../../src/services/userAccountService.js';
describe('DelayRepayService', () => {
    let delayRepayService;
    let userAccountService;
    const testUserId = 'test-user-claims-' + Date.now();
    beforeAll(async () => {
        delayRepayService = new DelayRepayService();
        userAccountService = new UserAccountService();
        // Create a test user
        await userAccountService.createUser({
            id: testUserId,
            name: 'Claims Tester',
            email: testUserId + '@example.com'
        });
    });
    it('should detect a delay and create a claim (mock)', async () => {
        const bookingId = 'test-booking-' + Date.now();
        const now = new Date();
        // Schedule it for 10:15 so it matches the mock delay in DarwinService
        // mock-2: std: 10:15, etd: 10:20 (5 mins delay)
        // Wait, 5 mins is not enough for 15 mins threshold.
        // mock-3: std: 10:30, etd: Cancelled (Cancelled matches)
        const departureTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 30, 0);
        await userAccountService.addBooking({
            id: bookingId,
            userId: testUserId,
            origin: 'Reading',
            destination: 'Cardiff Central',
            departureTime: departureTime.toISOString(),
            arrivalTime: new Date(departureTime.getTime() + 60 * 60 * 1000).toISOString(),
            price: 25.00,
            isSplitTicket: false,
            toc_name: 'GWR'
        });
        await delayRepayService.checkBookingForDelay(bookingId);
        const claims = await DatabaseService.query(`SELECT * FROM claims WHERE booking_id = '${bookingId}'`);
        expect(claims.length).toBe(1);
        expect(claims[0].status).toBe('ELIGIBLE_FOR_CLAIM');
    });
});
//# sourceMappingURL=delayRepayService.test.js.map