import { UserAccountService } from '../../src/services/userAccountService.js';
import { DatabaseService } from '../../src/services/databaseService.js';
describe('UserAccountService', () => {
    let userAccountService;
    const testUserId = 'test-user-' + Date.now();
    beforeAll(() => {
        userAccountService = new UserAccountService();
    });
    it('should create and retrieve a user', async () => {
        const user = {
            id: testUserId,
            name: 'Test User',
            email: testUserId + '@example.com',
            preferences: 'First Class'
        };
        await userAccountService.createUser(user);
        const retrievedUser = await userAccountService.getUser(testUserId);
        expect(retrievedUser).toBeDefined();
        expect(retrievedUser?.name).toBe(user.name);
    });
    it('should add and retrieve a railcard', async () => {
        await userAccountService.addRailcard(testUserId, '16-25 Railcard', '2027-01-01');
        const railcards = await userAccountService.getRailcards(testUserId);
        expect(railcards.length).toBeGreaterThan(0);
        expect(railcards[0].type).toBe('16-25 Railcard');
    });
    it('should add and retrieve a booking', async () => {
        const booking = {
            id: 'booking-' + Date.now(),
            userId: testUserId,
            origin: 'Bristol',
            destination: 'London',
            departureTime: '2026-06-06T09:00:00Z',
            arrivalTime: '2026-06-06T10:30:00Z',
            price: 45.50,
            isSplitTicket: false
        };
        await userAccountService.addBooking(booking);
        const bookings = await userAccountService.getBookings(testUserId);
        expect(bookings.length).toBeGreaterThan(0);
        expect(bookings[0].origin).toBe('Bristol');
    });
});
//# sourceMappingURL=userAccountService.test.js.map