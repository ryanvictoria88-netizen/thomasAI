import { JourneyPlanner } from "../../../src/services/nlp/journeyPlanner.js";
describe("JourneyPlanner", () => {
    let journeyPlanner;
    beforeEach(() => {
        journeyPlanner = new JourneyPlanner();
    });
    it("should return options for a valid journey search", async () => {
        const result = await journeyPlanner.planJourney("Get me from Bristol to London");
        expect(result.options.length).toBeGreaterThan(0);
        expect(result.requiresClarification).toBe(false);
        expect(result.message).toContain("I found");
    });
    it("should return live status for a valid station", async () => {
        const result = await journeyPlanner.planJourney("What is the status of Euston?");
        expect(result.liveStatus).toBeDefined();
        expect(result.liveStatus?.length).toBeGreaterThan(0);
        expect(result.message).toContain("live departure board");
    });
    it("should handle missing information by requesting clarification", async () => {
        const result = await journeyPlanner.planJourney("Get me to London");
        expect(result.requiresClarification).toBe(true);
        expect(result.message).toBe("Where are you starting from?");
    });
});
//# sourceMappingURL=journeyPlanner.test.js.map