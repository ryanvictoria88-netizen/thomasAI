import { TicketingService } from "../../../src/services/rail/ticketingService.js";
describe("TicketingService", () => {
    let ticketingService;
    beforeEach(() => {
        ticketingService = new TicketingService();
    });
    it("should return journey options including split tickets (mock)", async () => {
        const results = await ticketingService.searchFares({
            fromStation: "Bristol Temple Meads",
            toStation: "London Paddington",
            outboundDateTime: "2026-06-07T09:00:00Z",
            isArriveBy: false,
            passengers: 1
        });
        expect(results.length).toBeGreaterThan(0);
        const splitTicket = results.find(r => r.isSplitTicket);
        expect(splitTicket).toBeDefined();
        if (splitTicket) {
            expect(splitTicket.savings).toBeGreaterThan(0);
            expect(splitTicket.origin).toBe("Bristol Temple Meads");
        }
    });
});
//# sourceMappingURL=ticketingService.test.js.map