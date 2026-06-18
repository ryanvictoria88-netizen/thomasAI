import { DarwinService } from "../../../src/services/rail/darwinService.js";
describe("DarwinService", () => {
    let darwinService;
    beforeEach(() => {
        darwinService = new DarwinService();
    });
    it("should look up a CRS code from the database", async () => {
        const crs = await darwinService.lookupCrs("Paddington");
        expect(crs).toBe("PAD");
    });
    it("should return departure board data (mock)", async () => {
        const departures = await darwinService.getDepartures("PAD");
        expect(departures.length).toBeGreaterThan(0);
        expect(departures[0].std).toBeDefined();
        expect(departures[0].destination).toBeDefined();
    });
});
//# sourceMappingURL=darwinService.test.js.map